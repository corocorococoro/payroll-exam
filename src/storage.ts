import { ref, watch } from 'vue'
import { empty, validProgress, type Progress } from './study'

export const state = ref<Progress>(empty())
export const saving = ref('準備中')
export const ready = ref(false)
export const warning = ref('')
const revision = 'payroll-2026-v2'
let db: IDBDatabase
let previous: string | undefined
function persist(snapshot: string) {
  if (warning.value) return
  saving.value = '保存中'
  try {
    const tx = db.transaction('progress', 'readwrite')
    const records = tx.objectStore('progress')
    const check = records.get(revision)
    check.onsuccess = () => {
      // 同じブラウザで別のタブから書き込まれた場合は古い状態で上書きしない。
      if (check.result !== previous) {
        warning.value =
          '別のタブで更新されました。この画面の保存を止めています。記録を必要に応じて書き出し、再読み込みしてください。'
        tx.abort()
      } else records.put(snapshot, revision)
    }
    tx.oncomplete = () => {
      previous = snapshot
      saving.value = '保存済み'
    }
    tx.onabort = () => {
      warning.value ||= '記録を保存できません。「記録」からバックアップを保存してください。'
    }
  } catch {
    warning.value = '端末に保存できません。閉じる前に「記録」から書き出してください。'
  }
}
export async function init() {
  try {
    db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('kyuyo-study', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('progress')
      open.onsuccess = () => resolve(open.result)
      open.onerror = open.onblocked = () => reject()
    })
    previous = await new Promise<string | undefined>((resolve, reject) => {
      const read = db.transaction('progress').objectStore('progress').get(revision)
      read.onsuccess = () => resolve(read.result)
      read.onerror = () => reject()
    })
    if (previous !== undefined) {
      const data = JSON.parse(previous)
      if (!validProgress(data)) throw Error()
      state.value = data
    }
    saving.value = previous ? '保存済み' : '端末に自動保存'
    watch(state, () => persist(JSON.stringify(state.value)), { deep: true })
  } catch {
    warning.value =
      '端末の記録を開けないため、一時モードです。閉じる前に「記録」からバックアップを保存してください。'
  }
  ready.value = true
}
