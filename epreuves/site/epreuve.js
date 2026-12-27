import { api, currentUser, formatTime } from './app.js'

const slug = new URL(location.href).searchParams.get('slug')
const $ = (id) => document.getElementById(id)
const err = (msg) => { $('error').textContent = msg }
let deadline = 0
let timerId = 0
let epreuve = null

function renderQuestions(state) {
  const form = $('questions')
  form.hidden = false
  form.innerHTML = ''
  for (const q of epreuve.questions) {
    const block = document.createElement('fieldset')
    block.style.border = '0'
    block.style.padding = '0'
    const legend = document.createElement('legend')
    legend.textContent = `${q.ordre}. ${q.enonce} (${q.points} pt${q.points > 1 ? 's' : ''})`
    legend.style.marginBottom = '0.5rem'
    block.append(legend)
    if (q.type === 'qcm') {
      const wrap = document.createElement('div')
      wrap.className = 'choices'
      q.choix.forEach((choice, index) => {
        const label = document.createElement('label')
        const input = document.createElement('input')
        input.type = 'radio'
        input.name = q.id
        input.value = String(index)
        input.checked = state.answers?.[q.id] === String(index)
        input.onchange = () => save(q.id, input.value)
        label.append(input, document.createTextNode(` ${choice}`))
        wrap.append(label)
      })
      block.append(wrap)
    } else {
      const input = document.createElement('input')
      input.type = 'text'
      input.name = q.id
      input.setAttribute('aria-label', `Réponse à la question ${q.ordre}`)
      input.value = state.answers?.[q.id] ?? ''
      input.onchange = () => save(q.id, input.value)
      block.append(input)
    }
    form.append(block)
  }
  const send = document.createElement('button')
  send.type = 'button'
  send.textContent = 'Terminer et envoyer'
  send.onclick = submitExam
  form.append(send)
}

async function save(questionId, value) {
  try {
    await api(`/epreuves/${slug}/reponse`, { method: 'POST', body: { questionId, value } })
    err('')
  } catch (e) {
    err(e.message)
  }
}

function startClock(endAt) {
  deadline = endAt
  const tick = () => {
    const left = deadline - Date.now()
    $('timer').textContent = formatTime(left)
    if (left <= 0) {
      clearInterval(timerId)
      submitExam(true)
    }
  }
  tick()
  timerId = setInterval(tick, 500)
}

async function startExam() {
  err('')
  try {
    const state = await api(`/epreuves/${slug}/demarrer`, { method: 'POST' })
    $('start-row').hidden = true
    startClock(state.startedAt + state.durationMs)
    renderQuestions(state)
  } catch (e) {
    err(e.message)
  }
}

async function submitExam(automatic = false) {
  clearInterval(timerId)
  try {
    const { score, total } = await api(`/epreuves/${slug}/soumettre`, { method: 'POST' })
    $('questions').hidden = true
    $('timer').textContent = automatic ? 'Temps écoulé' : ''
    $('result').hidden = false
    $('score').textContent = `Ton score : ${score} / ${total}`
  } catch (e) {
    err(e.message)
  }
}

async function init() {
  if (!slug) return err('Épreuve non précisée.')
  try {
    epreuve = await api(`/epreuves/${slug}`)
  } catch (e) {
    return err(e.message)
  }
  $('titre').textContent = epreuve.titre
  $('infos').textContent = `Durée : ${epreuve.duree_min} minutes · ${epreuve.questions.length} questions`
  const user = await currentUser()
  if (!user) {
    err('Connecte-toi depuis la page d’accueil pour faire l’épreuve.')
    return
  }
  const state = await api(`/epreuves/${slug}/etat`)
  if (state.submitted) {
    err('Tu as déjà soumis cette épreuve.')
    return
  }
  if (state.started) {
    // Reprise : le chronomètre reprend là où il en était, et les réponses sont restaurées.
    $('start-row').hidden = true
    startClock(state.startedAt + state.durationMs)
    renderQuestions(state)
    return
  }
  $('start-row').hidden = false
  $('start').onclick = startExam
}

init()
