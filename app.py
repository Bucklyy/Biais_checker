import argparse
import json
import re
from http.client import HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener


ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
DEFAULT_MODEL = "qwen3:4b-instruct-2507-q4_K_M"
MAX_REQUEST_BYTES = 128_000
MAX_RESPONSE_BYTES = 64_000
KINDS = ("observation", "hypothese", "decision", "resultat", "relecture")
BIASES = ("ancrage", "confirmation")
STATUSES = ("signal_possible", "aucun_signal_documente", "donnees_insuffisantes")
EVENT_ID = re.compile(r"e[1-9][0-9]{0,3}")
EVENT_TIME = re.compile(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]")
ASSETS = {
    "/": ("index.html", "text/html"),
    "/index.html": ("index.html", "text/html"),
    "/styles.css": ("styles.css", "text/css"),
    "/app.js": ("app.js", "text/javascript"),
    "/cases.js": ("cases.js", "text/javascript"),
}


class RequestError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def unique_json_object(pairs):
    fields = {}
    for key, value in pairs:
        if key in fields:
            raise ValueError("Clé JSON répétée.")
        fields[key] = value
    return fields


def has_fields(value, *fields):
    return isinstance(value, dict) and value.keys() == set(fields)


def is_text(value, max_length):
    if not isinstance(value, str) or len(value) > max_length or not value.strip():
        return False
    # json.loads peut décoder un demi-caractère Unicode isolé écrit avec \u.
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return True


def validate_events(body):
    if not has_fields(body, "events"):
        raise ValueError("Envoyez uniquement la chronologie dans le champ events.")
    events = body["events"]
    if not isinstance(events, list) or not 2 <= len(events) <= 20:
        raise ValueError("La chronologie doit contenir de 2 à 20 événements.")

    used_ids = set()
    previous_time = ""
    for event in events:
        if not has_fields(event, "id", "time", "kind", "text"):
            raise ValueError("Chaque événement doit contenir id, time, kind et text.")
        event_id, time = event["id"], event["time"]
        if not is_text(event_id, 5) or not EVENT_ID.fullmatch(event_id) or event_id in used_ids:
            raise ValueError("Chaque événement doit avoir un identifiant unique comme e1.")
        if not is_text(time, 5) or not EVENT_TIME.fullmatch(time) or time < previous_time:
            raise ValueError("Indiquez les heures au format HH:mm, dans l’ordre chronologique.")
        if event["kind"] not in KINDS:
            raise ValueError("Un événement contient un type inconnu.")
        if not is_text(event["text"], 500):
            raise ValueError("Le texte de chaque événement doit contenir de 1 à 500 caractères.")
        used_ids.add(event_id)
        previous_time = time
    return events


def object_schema(**properties):
    return {
        "type": "object",
        "properties": properties,
        "required": list(properties),
        "additionalProperties": False,
    }


def result_schema(events):
    text_field = {"type": "string"}
    event_ids = [event["id"] for event in events]
    decision_ids = [event["id"] for event in events if event["kind"] == "decision"]
    bias = object_schema(
        evidence_ids={"type": "array", "items": {"type": "string", "enum": event_ids}},
        explanation=text_field,
        limit=text_field,
        status={"type": "string", "enum": list(STATUSES)},
    )
    decision_id = {"type": "string", "enum": decision_ids} if decision_ids else text_field
    return object_schema(
        biases=object_schema(ancrage=bias, confirmation=bias),
        exam_questions={
            "type": "array",
            "maxItems": 4 if decision_ids else 0,
            "items": object_schema(evidence_id=decision_id, question=text_field),
        },
    )


def validate_result(result, events):
    if not has_fields(result, "biases", "exam_questions") or not has_fields(result["biases"], *BIASES):
        raise ValueError("Format d’analyse invalide.")
    kinds_by_id = {event["id"]: event["kind"] for event in events}
    for bias in result["biases"].values():
        if not has_fields(bias, "status", "evidence_ids", "explanation", "limit"):
            raise ValueError("Format de signal invalide.")
        if bias["status"] not in STATUSES:
            raise ValueError("Statut de signal invalide.")
        evidence = bias["evidence_ids"]
        if not isinstance(evidence, list) or len(evidence) > len(kinds_by_id):
            raise ValueError("Références d’événements invalides.")
        if any(not isinstance(event_id, str) or event_id not in kinds_by_id for event_id in evidence):
            raise ValueError("Référence à un événement inconnu.")
        if len(set(evidence)) != len(evidence):
            raise ValueError("Référence à un événement répétée.")
        if bias["status"] == "signal_possible" and not evidence:
            raise ValueError("Le signal possible doit citer au moins un événement de la chronologie.")
        if not is_text(bias["explanation"], 600) or not is_text(bias["limit"], 600):
            raise ValueError("Explication ou limite invalide.")

    questions = result["exam_questions"]
    if not isinstance(questions, list) or len(questions) > 4:
        raise ValueError("Format des questions de relecture invalide.")
    for item in questions:
        if not has_fields(item, "evidence_id", "question") or not is_text(item["question"], 400):
            raise ValueError("Question de relecture invalide.")
        event_id = item["evidence_id"]
        if not isinstance(event_id, str) or kinds_by_id.get(event_id) != "decision":
            raise ValueError("La question de relecture doit citer une décision.")
    return result


def analyse_with_ollama(events, model, prompt):
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": prompt},
            {"role": "user", "content": json.dumps({"events": events}, ensure_ascii=False)},
        ],
        "format": result_schema(events),
        "stream": False,
        "truncate": False,
        "options": {"temperature": 0, "num_ctx": 8_192, "num_predict": 700},
    }
    request = Request(
        OLLAMA_URL,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    ollama = build_opener(ProxyHandler({}), NoRedirect())
    try:
        with ollama.open(request, timeout=180) as response:
            raw = response.read(MAX_RESPONSE_BYTES + 1)
    except HTTPError as error:
        error.close()
        if error.code == 404:
            raise RequestError(503, f"Le modèle {model} est introuvable. Installez-le avec ollama pull {model}.") from None
        raise RequestError(502, "Ollama a refusé l’analyse. Vérifiez le modèle choisi et la version d’Ollama.") from None
    except (TimeoutError, URLError) as error:
        if isinstance(error, TimeoutError) or isinstance(error.reason, TimeoutError):
            raise RequestError(504, "Ollama a dépassé le délai de réponse.") from None
        raise RequestError(503, "Ollama est inaccessible. Démarrez Ollama sur cet ordinateur.") from None
    except (OSError, HTTPException):
        raise RequestError(502, "La connexion à Ollama a été interrompue.") from None

    try:
        if len(raw) > MAX_RESPONSE_BYTES:
            raise ValueError("Réponse trop longue.")
        response = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_json_object)
        result = json.loads(response["message"]["content"], object_pairs_hook=unique_json_object)
        return validate_result(result, events)
    except (ValueError, KeyError, TypeError, RecursionError):
        raise RequestError(502, "Ollama a renvoyé une analyse incomplète ou non conforme.") from None


class Handler(BaseHTTPRequestHandler):
    timeout = 15

    def send_body(self, status, content_type, body):
        self.send_response(status)
        self.send_header("Content-Type", f"{content_type}; charset=UTF-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, status, value):
        self.send_body(status, "application/json", json.dumps(value, ensure_ascii=False).encode("utf-8"))

    def do_GET(self):
        asset = ASSETS.get(self.path.partition("?")[0])
        if asset is None:
            self.send_json(404, {"error": "Page introuvable."})
            return
        filename, content_type = asset
        try:
            body = (ROOT / "web" / filename).read_bytes()
        except OSError:
            self.send_json(404, {"error": "Fichier de la démo introuvable."})
            return
        self.send_body(200, content_type, body)

    def read_events(self):
        port = self.server.server_port
        hosts = self.headers.get_all("Host", [])
        origins = self.headers.get_all("Origin", [])
        allowed_hosts = {f"{HOST}:{port}", f"localhost:{port}"}
        if port == 80:
            allowed_hosts.update((HOST, "localhost"))
        if len(hosts) != 1 or hosts[0] not in allowed_hosts:
            raise RequestError(403, "Ouvrez la démo depuis son adresse locale.")
        if origins and origins != [f"http://{hosts[0]}"]:
            raise RequestError(403, "L’origine de cette requête ne correspond pas à la démo.")
        if len(self.headers.get_all("Content-Type", [])) != 1 or self.headers.get_content_type() != "application/json":
            raise RequestError(415, "La requête doit utiliser le format application/json.")
        lengths = self.headers.get_all("Content-Length", [])
        if "Transfer-Encoding" in self.headers or len(lengths) != 1 or not re.fullmatch(r"[0-9]{1,10}", lengths[0]):
            raise RequestError(400, "La requête doit indiquer une longueur de contenu valide.")
        length = int(lengths[0])
        if length > MAX_REQUEST_BYTES:
            raise RequestError(413, "La chronologie à analyser est trop volumineuse.")

        try:
            raw = self.rfile.read(length)
        except TimeoutError:
            raise RequestError(408, "Le délai de lecture de la chronologie est dépassé.") from None
        if len(raw) != length:
            raise RequestError(400, "La chronologie envoyée est incomplète.")
        try:
            body = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_json_object)
        except (ValueError, RecursionError):
            raise RequestError(400, "Le contenu doit être un objet JSON valide en UTF-8.") from None
        try:
            return validate_events(body)
        except ValueError as error:
            raise RequestError(400, str(error)) from None

    def do_POST(self):
        if self.path != "/api/analyse":
            self.send_json(404, {"error": "Page introuvable."})
            return
        try:
            events = self.read_events()
            result = analyse_with_ollama(events, self.server.model, self.server.prompt)
        except RequestError as error:
            self.send_json(error.status, {"error": str(error)})
            return
        self.send_json(200, {"source": "ollama", "model": self.server.model, "result": result})

    def log_message(self, format, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description="Lance la démo locale de relecture clinique.")
    parser.add_argument("--model", default=DEFAULT_MODEL, help="nom du modèle local dans Ollama")
    parser.add_argument("--port", type=int, default=8000, help="port de la démo (8000 par défaut)")
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}", args.model):
        parser.error("nom de modèle Ollama invalide")
    if not 0 <= args.port <= 65_535:
        parser.error("le port doit être compris entre 0 et 65535")

    prompt = (ROOT / "prompt.txt").read_text(encoding="utf-8")
    with ThreadingHTTPServer((HOST, args.port), Handler) as server:
        server.model = args.model
        server.prompt = prompt
        print(f"Démo locale sur http://{HOST}:{server.server_port} avec le modèle {args.model}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
