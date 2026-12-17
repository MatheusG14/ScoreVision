'use client'

import { useState, useEffect } from 'react'
import { useTheme } from '@/components/ThemeProvider'
import { soundManager } from '@/lib/sound'

interface SoundPreferences {
  enabled: boolean
  volume: number
  favoritesOnly: boolean
  events: {
    goal: boolean
    red_card: boolean
    yellow_card: boolean
    penalty: boolean
    substitution: boolean
    whistle: boolean
  }
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()

  const [soundConfig, setSoundConfig] = useState<SoundPreferences>({
    enabled: false,
    volume: 70,
    favoritesOnly: false,
    events: {
      goal: true,
      red_card: true,
      yellow_card: true,
      penalty: true,
      substitution: true,
      whistle: true,
    },
  })

  const [notificationsEnabled, setNotificationsEnabled] = useState(true)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('scorevision_sound_settings')
      if (saved) {
        const parsed = JSON.parse(saved)
        setSoundConfig((prev) => ({
          ...prev,
          enabled: parsed.enabled ?? soundManager.isEnabled(),
          volume: parsed.volume ? Math.round(parsed.volume * 100) : 70,
          events: { ...prev.events, ...(parsed.eventSounds || {}) },
        }))
      } else {
        setSoundConfig((prev) => ({
          ...prev,
          enabled: soundManager.isEnabled(),
        }))
      }
    } catch {}
  }, [])

  const handleToggleSound = (checked: boolean) => {
    setSoundConfig((prev) => ({ ...prev, enabled: checked }))
    if (checked) {
      soundManager.enableSound()
    } else {
      soundManager.disableSound()
    }
  }

  const handleVolumeChange = (value: number) => {
    setSoundConfig((prev) => ({ ...prev, volume: value }))
    soundManager.setVolume(value / 100)
  }

  const handleToggleEventSound = (eventKey: keyof SoundPreferences['events']) => {
    setSoundConfig((prev) => {
      const updatedEvents = { ...prev.events, [eventKey]: !prev.events[eventKey] }
      soundManager.saveSettings({ eventSounds: updatedEvents })
      return { ...prev, events: updatedEvents }
    })
  }

  const handleTestSound = (type: 'goal' | 'red_card' | 'whistle_start') => {
    if (!soundConfig.enabled) {
      soundManager.enableSound()
      setSoundConfig((prev) => ({ ...prev, enabled: true }))
    }
    soundManager.enqueue(type as any, Date.now())
  }

  const handleSaveAll = () => {
    soundManager.saveSettings({
      enabled: soundConfig.enabled,
      volume: soundConfig.volume / 100,
      eventSounds: soundConfig.events,
    })
    setSaveStatus('Preferências salvas com sucesso!')
    setTimeout(() => setSaveStatus(null), 3000)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <main className="container mx-auto px-4 py-6 max-w-3xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Configurações</h1>
          <p className="text-sm text-gray-500">Personalize áudio, notificações e aparência do ScoreVision.</p>
        </div>

        {saveStatus && (
          <div className="mb-6 p-4 rounded-lg bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300 text-sm font-medium border border-green-200 dark:border-green-800">
            {saveStatus}
          </div>
        )}

        <div className="space-y-6">
          {/* Seção 1: Tema da Interface */}
          <section className="rounded-lg border bg-white p-6 shadow-sm dark:border-white/10 dark:bg-midnight-850">
            <h2 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <span>🎨</span>
              <span>Aparência e Tema</span>
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setTheme('light')}
                className={`p-4 rounded-lg border text-left transition-all ${
                  theme === 'light'
                    ? 'border-primary-600 bg-primary-50/50 dark:bg-midnight-800 ring-2 ring-primary-500'
                    : 'border-gray-200 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-midnight-800'
                }`}
              >
                <div className="flex items-center space-x-2 font-medium mb-1">
                  <span>☀️</span>
                  <span>Tema Claro</span>
                </div>
                <p className="text-xs text-gray-500">Visual limpo com fundo branco</p>
              </button>

              <button
                onClick={() => setTheme('dark')}
                className={`p-4 rounded-lg border text-left transition-all ${
                  theme === 'dark'
                    ? 'border-primary-600 bg-primary-50/50 dark:bg-midnight-800 ring-2 ring-primary-500'
                    : 'border-gray-200 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-midnight-800'
                }`}
              >
                <div className="flex items-center space-x-2 font-medium mb-1">
                  <span>🌙</span>
                  <span>Tema Escuro</span>
                </div>
                <p className="text-xs text-gray-500">Ideal para ambientes noturnos</p>
              </button>
            </div>
          </section>

          {/* Seção 2: Efeitos Sonoros (ScoreVision Sound) */}
          <section className="rounded-lg border bg-white p-6 shadow-sm dark:border-white/10 dark:bg-midnight-850 space-y-5">
            <div className="flex items-center justify-between border-b pb-4 dark:border-white/10">
              <div>
                <h2 className="text-lg font-semibold flex items-center space-x-2">
                  <span>🔊</span>
                  <span>Efeitos Sonoros em Tempo Real</span>
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Áudios imediatos para gols, expulsões e apito do árbitro.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={soundConfig.enabled}
                  onChange={(e) => handleToggleSound(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
              </label>
            </div>

            {/* Controle de Volume */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium">Volume dos Efeitos</span>
                <span className="text-gray-500 font-mono">{soundConfig.volume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={soundConfig.volume}
                onChange={(e) => handleVolumeChange(parseInt(e.target.value))}
                disabled={!soundConfig.enabled}
                className="w-full accent-primary-600 disabled:opacity-40"
              />
            </div>

            {/* Somente Favoritos */}
            <div className="flex items-center justify-between py-2">
              <div>
                <span className="font-medium text-sm block">Tocar somente em jogos dos meus favoritos</span>
                <span className="text-xs text-gray-500">Silencia partidas de outros clubes.</span>
              </div>
              <input
                type="checkbox"
                checked={soundConfig.favoritesOnly}
                onChange={(e) => setSoundConfig((prev) => ({ ...prev, favoritesOnly: e.target.checked }))}
                disabled={!soundConfig.enabled}
                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
            </div>

            {/* Sons por Tipo de Evento */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-3">
                Eventos Habilitados
              </span>
              <div className="space-y-3">
                {[
                  { key: 'goal', label: 'Gol Marcado', icon: '⚽' },
                  { key: 'red_card', label: 'Cartão Vermelho', icon: '🟥' },
                  { key: 'yellow_card', label: 'Cartão Amarelo', icon: '🟨' },
                  { key: 'penalty', label: 'Pênalti Marcado', icon: '🎯' },
                  { key: 'substitution', label: 'Substituição', icon: '🔄' },
                  { key: 'whistle', label: 'Apito do Árbitro', icon: '🏁' },
                ].map(({ key, label, icon }) => (
                  <div key={key} className="flex items-center justify-between py-1">
                    <span className="text-sm flex items-center space-x-2">
                      <span>{icon}</span>
                      <span>{label}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={soundConfig.events[key as keyof SoundPreferences['events']]}
                      onChange={() => handleToggleEventSound(key as keyof SoundPreferences['events'])}
                      disabled={!soundConfig.enabled}
                      className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Testar Sons */}
            <div className="pt-3 border-t dark:border-white/10 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleTestSound('goal')}
                className="px-3 py-1.5 text-xs font-medium rounded border border-gray-300 hover:bg-gray-100 dark:border-white/10 dark:hover:bg-midnight-800"
              >
                ▶ Testar Gol
              </button>
              <button
                type="button"
                onClick={() => handleTestSound('red_card')}
                className="px-3 py-1.5 text-xs font-medium rounded border border-gray-300 hover:bg-gray-100 dark:border-white/10 dark:hover:bg-midnight-800"
              >
                ▶ Testar Vermelho
              </button>
              <button
                type="button"
                onClick={() => handleTestSound('whistle_start')}
                className="px-3 py-1.5 text-xs font-medium rounded border border-gray-300 hover:bg-gray-100 dark:border-white/10 dark:hover:bg-midnight-800"
              >
                ▶ Testar Apito
              </button>
            </div>
          </section>

          {/* Seção 3: Notificações */}
          <section className="rounded-lg border bg-white p-6 shadow-sm dark:border-white/10 dark:bg-midnight-850 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold flex items-center space-x-2">
                <span>🔔</span>
                <span>Notificações Push</span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Receba alertas de início de partida e gols mesmo em segundo plano.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </section>

          {/* Botão Salvar */}
          <div className="flex justify-end">
            <button
              onClick={handleSaveAll}
              className="px-6 py-2.5 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors shadow-sm"
            >
              Salvar Todas as Configurações
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
