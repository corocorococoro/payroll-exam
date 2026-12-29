// 登録完了時点では教材のダウンロードが終わっていない場合がある。
export async function registerOffline(): Promise<boolean> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return false
  try {
    const scope = new URL(import.meta.env.BASE_URL, document.baseURI)
    const script = new URL('sw.js', scope)
    const registration = await navigator.serviceWorker.register(script, {
      scope: scope.href,
      updateViaCache: 'none',
    })
    if (registration.active?.state === 'activated') return true
    const worker = registration.installing ?? registration.waiting ?? registration.active
    if (!worker) return false
    return new Promise((resolve) => {
      const check = () => {
        if (worker.state !== 'activated' && worker.state !== 'redundant') return
        worker.removeEventListener('statechange', check)
        resolve(worker.state === 'activated')
      }
      worker.addEventListener('statechange', check)
      check()
    })
  } catch {
    return false
  }
}
