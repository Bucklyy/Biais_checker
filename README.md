# Biais Checker

Prototype de recherche sur le raisonnement clinique. À partir d’une consultation fictive, il présente des passages à relire pour repérer des signaux possibles d’ancrage ou de confirmation. Il permet aussi de noter les examens dont le motif mérite d’être discuté. Utilisez uniquement des cas fictifs pendant cette démonstration.

## Ouvrir la démo

1. Dans l’Explorateur de fichiers, ouvrez le dossier `web`, puis double-cliquez sur [index.html](web/index.html).
2. Choisissez l’une des quatre consultations fictives. La relecture de démonstration s’affiche immédiatement. Cliquez sur une heure pour retrouver l’événement correspondant.
3. Ouvrez le journal de shadowing pour saisir votre observation d’une consultation jouée. Le bouton d’export télécharge ces notes sous forme de fichier JSON, un format de texte structuré.

Pour une présentation rapide, comparez le cas de la toux, qui montre deux signaux possibles, et celui des palpitations, qui montre une réévaluation documentée. Dans le second cas, regardez comment le motif de l’ECG est formulé avant l’arrivée du résultat.

### Essayer l’IA locale sous Windows

Le mode **IA locale** utilise Qwen3 4B, un modèle de langage déjà entraîné, via Ollama. Le téléchargement du modèle représente environ 2,5 Go. Ensuite, l’analyse se fait sur votre ordinateur, sans compte ni clé API. [Modèle Qwen3 4B](https://ollama.com/library/qwen3:4b-instruct-2507-q4_K_M)

1. Installez Python 3 si nécessaire, puis installez et ouvrez Ollama. [Python pour Windows](https://www.python.org/downloads/windows/) · [Ollama pour Windows](https://ollama.com/download/windows)
2. Ouvrez PowerShell dans le dossier du projet, puis lancez ces deux commandes dans l’ordre.

   ```powershell
   ollama pull qwen3:4b-instruct-2507-q4_K_M
   py -3 app.py
   ```

3. Laissez PowerShell ouvert. Dans le navigateur, ouvrez [la page locale](http://127.0.0.1:8000), choisissez **IA locale** et lancez l’analyse d’un cas fictif. Le premier résultat peut prendre un moment. Pour arrêter le serveur, faites `Ctrl+C` dans PowerShell.

Depuis cette page locale, vous pouvez aussi saisir votre propre simulation dans **Shadowing** et cliquer sur **Ouvrir dans l’analyse**.

La même application peut interroger un modèle plus grand. Pour comparer avec Qwen2.5 7B, téléchargez-le avec `ollama pull qwen2.5:7b`, puis relancez le serveur avec `py -3 app.py --model qwen2.5:7b`. Comparez les deux modèles sur les mêmes cas de test. Pour conserver une analyse sur l’ordinateur, choisissez avec `--model` un modèle enregistré localement dans Ollama. [Catalogue Qwen2.5](https://ollama.com/library/qwen2.5)

## Ce que l’on cherche à repérer

- **Ancrage possible** quand une hypothèse initiale est maintenue malgré une information nouvelle pertinente et que la trace laisse voir une absence de réévaluation. [Étude de Ly et al.](https://jamanetwork.com/journals/jamainternalmedicine/fullarticle/2806464)
- **Confirmation possible** quand la trace montre une recherche ou une interprétation sélective des informations qui appuient une hypothèse, par exemple lorsqu’un élément contraire disponible est écarté sans explication. [Expérience de Mendel et al.](https://www.cambridge.org/core/journals/psychological-medicine/article/abs/confirmation-bias-why-psychiatrists-stick-to-wrong-preliminary-diagnoses/C6F1B5201FC56502E3004A18702BAE5D)
- **Examen à revoir** quand sa justification manque ou mérite d’être discutée. La revue tient compte du contexte et des informations connues au moment de la décision, de l’objectif de l’examen et de ce que son résultat pouvait changer. Un résultat normal ou un examen répété peut être utile. [OFSP, pertinence des soins](https://www.bag.admin.ch/en/appropriate-patient-care) · [smarter medicine, recommandations suisses](https://www.smartermedicine.ch/fr/liste-top-5/radiologie)

Chaque signal décrit un épisode documenté. La grille d’évaluation peut retenir « signal possible », « aucun signal documenté » ou « données insuffisantes » pour chacun des biais. La décision de qualifier un examen de peu pertinent revient aux cliniciens chargés de la revue.

## Faire une séance de shadowing simulée

1. Jouez une consultation à trois. Une personne joue le patient, une autre le clinicien, la troisième observe en silence.
2. Notez dans l’ordre l’hypothèse initiale, les indices disponibles et nouveaux, les autres hypothèses discutées, les examens envisagés et leur motif au moment du choix. Distinguez les propos entendus de vos interprétations.
3. Après le jeu, demandez au clinicien ce qu’il envisageait, ce qui l’a fait changer d’avis et ce qu’un résultat d’examen devait changer. Notez séparément ce débrief et exportez le journal. [Bösner et al., observation et entretiens](https://bmjopen.bmj.com/content/9/5/e026222)

Le **shadowing** consiste ici à observer la consultation. Lors d’une étape ultérieure, le **mode silencieux** ferait tourner l’IA en parallèle et réserverait les résultats à l’équipe de recherche, sans effet sur la prise en charge. Si le projet passe à de vraies consultations en Suisse, clarifiez au préalable avec le partenaire clinique le consentement, le stockage des notes et la nécessité d’une autorisation éthique. [DECIDE-AI](https://www.nature.com/articles/s41591-022-01772-9) · [OFSP, recherche sur l’être humain](https://www.bag.admin.ch/fr/recherche-sur-letre-humain-autorisation)

## Où trouver les données

La source principale pour ce projet sera un jeu de scénarios joués et relus par des cliniciens. Pour chaque cas, gardez la chronologie, les annotations pour chaque biais, les extraits précis qui les justifient et les points à revoir concernant les examens. Prévoyez des cas avec signal, des cas témoins et des traces incomplètes.

Un exemple exploitable associe **une entrée** (les notes dans l’ordre des événements) à **une réponse de référence** (les statuts des deux biais, les passages cités et les questions sur les examens). L’export du journal fournit l’entrée à relire et à annoter.

- **DDXPlus** propose des profils et symptômes synthétiques en français et en anglais, sous licence CC BY. Ils peuvent servir de point de départ pour écrire des scénarios. Les annotations de biais observés restent à créer. [Mila, DDXPlus](https://mila-iqia.github.io/ddxplus/)
- **SimSAMU** fournit 61 appels médicaux simulés en français avec des transcriptions horodatées sous licence MIT. Ils donnent des exemples de dialogue à annoter pour les biais étudiés. [Medkit, SimSAMU](https://huggingface.co/datasets/medkit/simsamu)
- **BiasMedQA** permet de tester si le modèle se laisse influencer par le cadrage de questions médicales. Il mesure le comportement du modèle sur des questions d’examen. [Étude BiasMedQA](https://pubmed.ncbi.nlm.nih.gov/39433945/)
- **MIMIC-IV-Note** contient des résumés de sortie et des comptes rendus radiologiques dé-identifiés, accessibles sous conditions. Leur format peut servir de référence à une étape ultérieure. Ces documents apportent peu de traces du raisonnement au moment de prescrire. [PhysioNet, MIMIC-IV-Note](https://physionet.org/content/mimic-iv-note/2.2/)

## Adapter et évaluer le modèle

1. **Commencer par la consigne.** Donner au modèle préentraîné une grille de lecture et quelques exemples annotés dans la consigne, une méthode appelée *few-shot*. La consigne utilisée par la démo se trouve dans [prompt.txt](prompt.txt). Les réglages appris du modèle restent tels quels. Il renvoie un statut pour chaque biais, les événements sur lesquels il s’appuie et les informations manquantes. Sa capacité à repérer des signaux reste à mesurer.
2. **Préparer douze nouveaux scénarios.** Utiliser six cas pour affiner la consigne et réserver six cas pour le test. Garder dans le même groupe les versions d’un même cas, par exemple deux consultations dont seule la réaction à une information contradictoire change. Les quatre cas fournis servent à la démonstration.
3. **Comparer avec une double relecture.** Deux cliniciens annotent indépendamment les cas de test, puis discutent leurs désaccords avant de voir les résultats de l’IA. Compter les signaux repérés et les fausses alertes pour chaque biais. Vérifier que les passages cités étayent le signal, que le modèle s’abstient quand le contexte manque et que les questions portent sur des examens effectivement demandés. Inclure un examen au résultat normal dont le motif est clairement documenté.
4. **Envisager LoRA plus tard.** Si les mêmes erreurs persistent malgré une consigne claire et que l’équipe dispose d’un jeu d’annotations plus large et cohérent, LoRA permet d’entraîner un petit module ajouté au modèle de base. Comparer ensuite les deux versions sur un jeu de test indépendant. [Hu et al., LoRA](https://arxiv.org/abs/2106.09685)

Pour cette preuve de concept, le premier résultat attendu est de pouvoir rejouer une consultation, retrouver le passage cité par le modèle et discuter l’intérêt de cette relecture avec un clinicien.

Lors du premier essai de Qwen3 4B sur les quatre vignettes fournies, le modèle a proposé les quatre signaux attendus et quatre alertes supplémentaires. Il a aussi interrogé le motif de l’ECG alors que ce motif figurait dans la chronologie. Ces observations donnent des cas à étudier lors de la double relecture. L’évaluation sur des scénarios indépendants reste à faire.
