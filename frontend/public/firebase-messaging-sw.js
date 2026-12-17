// Service worker do Firebase Cloud Messaging (FCM).
// Registrado apenas quando o usuário aceita notificações.
// Não conflita com SW de PWA: este cuida só de push.
// A config web do Firebase NÃO é secreta — a segurança
// vem das Security Rules e do App Check.

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js')

// Busca a config pública em runtime (arquivo estático gerado no build —
// API routes não existem em export estático para Firebase Hosting)
fetch('/firebase-config.json')
  .then((r) => r.json())
  .then((config) => {
    if (!config.apiKey) return
    firebase.initializeApp(config)
    const messaging = firebase.messaging()

    messaging.onBackgroundMessage((payload) => {
      const titulo = payload.notification?.title || 'ScoreVision'
      const corpo = payload.notification?.body || ''
      const icone = payload.notification?.icon || '/icons/icon-192.png'
      self.registration.showNotification(titulo, {
        body: corpo,
        icon: icone,
        badge: '/icons/icon-192.png',
        data: payload.data || {},
      })
    })
  })
  .catch(() => { /* Firebase não configurado — SW fica inerte */ })
