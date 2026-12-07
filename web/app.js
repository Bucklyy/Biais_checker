const $ = (selector) => document.querySelector(selector)
const cases = globalThis.demoCases
const kinds = {
  observation: 'Observation',
  hypothese: 'Hypothèse',
  decision: 'Décision',
  resultat: 'Résultat',
  relecture: 'Réévaluation',
}
const biasNames = { ancrage: 'Ancrage', confirmation: 'Confirmation' }
const statusNames = {
  signal_possible: 'Signal possible',
  aucun_signal_documente: 'Aucun signal documenté',
  donnees_insuffisantes: 'Données insuffisantes',
}
const fileMode = location.protocol === 'file:'
const eventLimit = 20
const customId = 'simulation'
const liveResults = new Map()
const caseList = $('#case-list')
const results = $('#results')
const analysisStatus = $('#analysis-status')
const runButton = $('#run-analysis')
const journalForm = $('#journal-form')
const journalEvents = $('#journal-events')
const journalStatus = $('#journal-status')
const addEventButton = $('#add-event')

let selectedCase = cases[0]
let customCase = null
let activeRequest = null

function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function setStatus(node, message, error = false) {
  node.textContent = message
  node.classList.toggle('is-error', error)
}

function switchView(view) {
  for (const name of ['analysis', 'journal']) {
    const selected = name === view
    $(`#${name}-view`).hidden = !selected
    const navButton = $(`#nav-${name}`)
    if (selected) navButton.setAttribute('aria-current', 'page')
    else navButton.removeAttribute('aria-current')
  }
}

function renderCases() {
  caseList.replaceChildren()
  const displayedCases = customCase ? [...cases, customCase] : cases
  for (const item of displayedCases) {
    const option = element('button', 'case-option')
    option.type = 'button'
    option.dataset.caseId = item.id
    option.setAttribute('aria-pressed', item === selectedCase)
    option.append(element('strong', '', item.title), element('span', '', item.setting))
    option.addEventListener('click', () => selectCase(item))
    caseList.append(option)
  }
}

function selectCase(item) {
  if (item === selectedCase) return
  selectedCase = item
  for (const button of caseList.children) {
    button.setAttribute('aria-pressed', button.dataset.caseId === item.id)
  }
  renderCase()
}

function renderCase() {
  $('#case-title').textContent = selectedCase.title
  $('#case-summary').textContent = selectedCase.summary
  const timeline = $('#timeline')
  timeline.replaceChildren()
  for (const event of selectedCase.events) {
    const entry = element('li')
    entry.id = `event-${event.id}`
    entry.tabIndex = -1
    const time = element('time', '', event.time)
    time.dateTime = event.time
    const details = element('div')
    const kind = element('span', 'event-kind', kinds[event.kind])
    kind.dataset.kind = event.kind
    details.append(kind, element('p', '', event.text))
    entry.append(time, details)
    timeline.append(entry)
  }
  const demo = $('input[name="mode"][value="demo"]')
  demo.disabled = !selectedCase.reference
  if (demo.disabled) $('input[name="mode"][value="ollama"]').checked = true
  updateMode()
}

function getDemoResult() {
  const { signals, no_signals: noSignals, exam_questions: examQuestions, exam_note: examNote } = selectedCase.reference
  const biases = {}
  for (const type of Object.keys(biasNames)) {
    const signal = signals.find((item) => item.type === type)
    biases[type] = signal ? { ...signal, status: 'signal_possible' } : {
      status: 'aucun_signal_documente',
      evidence_ids: [],
      explanation: 'Aucun passage de ce cas n’a été retenu comme signal pour ce biais dans l’exemple préparé.',
      ...noSignals?.[type],
    }
  }
  return { biases, exam_questions: examQuestions, exam_note: examNote }
}

function evidenceLinks(ids) {
  const links = element('div', 'evidence-list')
  for (const id of ids) {
    const event = selectedCase.events.find((item) => item.id === id)
    const target = document.getElementById(`event-${id}`)
    if (!event || !target) continue
    const button = element('button', 'evidence', event.time)
    button.type = 'button'
    button.setAttribute('aria-label', `Voir ${kinds[event.kind].toLowerCase()} à ${event.time}`)
    button.addEventListener('click', () => {
      $('.is-highlighted')?.classList.remove('is-highlighted')
      target.classList.add('is-highlighted')
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'nearest' })
    })
    links.append(button)
  }
  return links
}

function renderResults(result) {
  results.replaceChildren()
  for (const [type, name] of Object.entries(biasNames)) {
    const bias = result.biases[type]
    const card = element('article', 'result-card')
    const heading = element('div', 'result-heading')
    const verdict = element('span', 'verdict', statusNames[bias.status])
    verdict.dataset.status = bias.status
    heading.append(element('h3', '', name), verdict)
    card.append(heading, element('p', '', bias.explanation))
    if (bias.limit) card.append(element('p', 'limit', bias.limit))
    if (bias.evidence_ids.length) card.append(evidenceLinks(bias.evidence_ids))
    results.append(card)
  }

  const exams = element('section', 'exam-review')
  exams.append(element('h3', '', 'Examens à discuter'))
  if (result.exam_questions.length) {
    const list = element('ul')
    for (const item of result.exam_questions) {
      const row = element('li')
      row.append(element('p', '', item.question), evidenceLinks([item.evidence_id]))
      list.append(row)
    }
    exams.append(list)
  } else if (result.exam_note) {
    exams.append(element('p', '', result.exam_note.text), evidenceLinks(result.exam_note.evidence_ids))
  } else {
    exams.append(element('p', 'subtle', 'Aucune question de relecture signalée dans ce résultat.'))
  }
  results.append(exams)
}

function updateMode() {
  activeRequest?.abort()
  activeRequest = null
  runButton.disabled = false
  results.setAttribute('aria-busy', 'false')
  results.replaceChildren()
  $('.is-highlighted')?.classList.remove('is-highlighted')
  setStatus(analysisStatus, '')

  const demoMode = $('input[name="mode"]:checked').value === 'demo'
  $('#analysis-actions').hidden = demoMode
  if (demoMode) {
    setStatus(analysisStatus, 'Exemple rédigé pour la démonstration.')
    renderResults(getDemoResult())
    return
  }

  runButton.hidden = fileMode
  const help = $('#local-help')
  help.textContent = fileMode
    ? 'Démarrez Ollama et le serveur Python décrit dans le README. Saisissez vos relevés à analyser depuis la page locale.'
    : 'Les événements de ce cas sont transmis à Ollama sur cet ordinateur quand vous lancez l’analyse.'
  if (fileMode) {
    const link = element('a', '', 'Ouvrir la page locale')
    link.href = 'http://127.0.0.1:8000/'
    link.target = '_blank'
    link.rel = 'noopener'
    help.append(' ', link)
  }
  const saved = liveResults.get(selectedCase.id)
  if (saved) displayLiveResult(saved)
}

function displayLiveResult(payload) {
  setStatus(analysisStatus, `Réponse générée par ${payload.model}.`)
  renderResults(payload.result)
}

async function runAnalysis() {
  if (fileMode || activeRequest) return
  const controller = new AbortController()
  const item = selectedCase
  activeRequest = controller
  liveResults.delete(item.id)
  runButton.disabled = true
  results.replaceChildren()
  results.setAttribute('aria-busy', 'true')
  setStatus(analysisStatus, 'Analyse locale en cours. Cela peut prendre quelques minutes selon l’ordinateur.')
  try {
    const response = await fetch('/api/analyse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: item.events }),
      signal: controller.signal,
    })
    const payload = await response.json()
    if (activeRequest !== controller) return
    if (!response.ok) {
      setStatus(analysisStatus, payload.error || 'Le serveur local n’a pas pu terminer l’analyse.', true)
      return
    }
    displayLiveResult(payload)
    liveResults.set(item.id, payload)
  } catch (error) {
    if (activeRequest === controller) {
      setStatus(analysisStatus, 'Impossible de lire la réponse du serveur local. Vérifiez que le terminal du prototype est encore ouvert.', true)
    }
  } finally {
    if (activeRequest === controller) {
      activeRequest = null
      runButton.disabled = false
      results.setAttribute('aria-busy', 'false')
    }
  }
}

function updateJournalRows() {
  for (const [index, row] of Array.from(journalEvents.children).entries()) {
    row.querySelector('legend').textContent = `Événement ${index + 1}`
    row.querySelector('.remove-event').disabled = journalEvents.children.length <= 2
  }
  addEventButton.disabled = journalEvents.children.length >= eventLimit
}

function addJournalRow(focus = false) {
  if (journalEvents.children.length >= eventLimit) return
  const row = $('#journal-event-template').content.firstElementChild.cloneNode(true)
  row.querySelector('.remove-event').addEventListener('click', () => {
    row.remove()
    updateJournalRows()
    addEventButton.focus()
  })
  journalEvents.append(row)
  updateJournalRows()
  if (focus) row.querySelector('input').focus()
}

function readJournal() {
  setStatus(journalStatus, '')
  if (!journalForm.reportValidity()) return null
  const name = $('#journal-name')
  const title = name.value.trim()
  if (!title) {
    setStatus(journalStatus, 'Saisissez un titre pour la simulation.', true)
    name.focus()
    return null
  }

  const events = []
  for (const row of journalEvents.children) {
    const timeField = row.querySelector('[data-field="time"]')
    const time = timeField.value
    const textField = row.querySelector('[data-field="text"]')
    const text = textField.value.trim()
    if (!text) {
      setStatus(journalStatus, 'Ajoutez une note à chaque événement.', true)
      textField.focus()
      return null
    }
    if (events.length && time < events.at(-1).time) {
      setStatus(journalStatus, 'Saisissez les événements dans l’ordre chronologique.', true)
      timeField.focus()
      return null
    }
    const kind = row.querySelector('[data-field="kind"]').value
    events.push({ id: `e${events.length + 1}`, time, kind, text })
  }
  return { title, events }
}

function openJournal(event) {
  event.preventDefault()
  const journal = readJournal()
  if (!journal) return
  customCase = { ...journal, id: customId, setting: 'Simulation personnelle', summary: 'Événements relevés dans le journal de shadowing.' }
  liveResults.delete(customId)
  selectedCase = customCase
  renderCases()
  renderCase()
  switchView('analysis')
  caseList.querySelector(`[data-case-id="${customId}"]`).focus()
}

function exportJournal() {
  const journal = readJournal()
  if (!journal) return
  const contents = new Blob([JSON.stringify(journal, null, 2)], { type: 'application/json' })
  const link = element('a')
  link.href = URL.createObjectURL(contents)
  link.download = 'shadowing-simulation.json'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  setStatus(journalStatus, 'Export du relevé lancé.')
}

$('#nav-analysis').addEventListener('click', () => switchView('analysis'))
$('#nav-journal').addEventListener('click', () => switchView('journal'))
for (const option of document.querySelectorAll('input[name="mode"]')) {
  option.addEventListener('change', updateMode)
}
runButton.addEventListener('click', runAnalysis)
addEventButton.addEventListener('click', () => addJournalRow(true))
$('#export-journal').addEventListener('click', exportJournal)
journalForm.addEventListener('submit', openJournal)

addJournalRow()
addJournalRow()
renderCases()
renderCase()
