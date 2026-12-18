import type { Module } from '../../contracts'
export default {
  id: 'speech',
  label: '英文发音',
  description: '点击时使用浏览器的英语朗读功能，优先本机语音',
  activate(c) {
    let active: SpeechSynthesisUtterance | null = null,
      timer = 0
    const stop = () => {
      clearTimeout(timer)
      if (active) {
        active = null
        window.speechSynthesis?.cancel()
      }
    }
    c.scope.add(stop)
    c.scope.on(window, 'pagehide', stop)
    c.provide('speech.english', (word: string, lang = 'en-US') => {
      const synth = window.speechSynthesis
      if (!synth || !window.SpeechSynthesisUtterance)
        return c.say('浏览器不支持朗读，可点查词听发音')
      stop()
      const voices = synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang))
      const exact = voices.filter(
        (v) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase(),
      )
      const voice =
        exact.find((v) => v.localService) ||
        exact[0] ||
        voices.find((v) => v.localService) ||
        voices[0]
      if (voices.length && !exact.length) c.say('缺少所选口音，使用可用英语语音')
      const u = new SpeechSynthesisUtterance(word)
      u.lang = voice?.lang || lang
      if (voice) u.voice = voice
      u.rate = 0.86
      u.onend = () => {
        if (active === u) {
          active = null
          clearTimeout(timer)
        }
      }
      u.onerror = () => {
        if (active === u) {
          active = null
          clearTimeout(timer)
          c.say('发音不可用，请检查英语语音包或点查词')
        }
      }
      u.onstart = () => {
        if (active === u) clearTimeout(timer)
      }
      active = u
      timer = window.setTimeout(() => {
        if (active === u) {
          stop()
          c.say('朗读没有启动，可点查词听发音')
        }
      }, 6000)
      try {
        synth.speak(u)
      } catch {
        stop()
        c.say('无法朗读，请检查系统英语语音')
      }
    })
  },
} satisfies Module
