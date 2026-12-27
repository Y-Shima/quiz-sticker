import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { fileToJpeg, frameToJpeg } from '../lib/photo.ts'
import { state } from '../state.ts'
import { header, render } from '../ui.ts'
import { showCharacter } from './character.ts'
import { showConsent } from './consent.ts'

export function showCamera(): void {
  const s = t()
  const el = render(`
    ${header(s.cameraTitle)}
    <div class="screen-body items-center justify-start gap-3">
      <p class="text-center text-gray-600">${esc(s.cameraDesc)}</p>
      <p class="text-center text-sm font-medium text-red-500">${esc(s.notStored)}</p>
      <div class="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-black">
        <!-- The preview is mirrored like a selfie. The frame that is sent is the real (not mirrored) image. -->
        <video id="selfie-video" autoplay playsinline muted class="h-full w-full object-cover" style="transform: scaleX(-1);"></video>
      </div>
      <p id="camera-error" class="hidden text-center text-sm font-semibold text-red-600">${esc(s.cameraFailed)}</p>
      <button id="btn-capture" class="btn-primary">${esc(s.capture)}</button>
      <button id="btn-pick" class="btn-secondary">${esc(s.pickFile)}</button>
      <input id="file" type="file" accept="image/*" capture="user" class="hidden" />
      <button id="btn-back" class="btn-secondary">${esc(s.back)}</button>
    </div>`)
  const video = el.querySelector<HTMLVideoElement>('#selfie-video')!
  const error = el.querySelector<HTMLElement>('#camera-error')!
  const capture = el.querySelector<HTMLButtonElement>('#btn-capture')!
  const file = el.querySelector<HTMLInputElement>('#file')!
  let stream: MediaStream | null = null
  const stop = () => stream?.getTracks().forEach((tr) => tr.stop())

  capture.disabled = true
  navigator.mediaDevices
    ?.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } })
    .then((st) => {
      stream = st
      video.srcObject = st
      capture.disabled = false
    })
    .catch(() => error.classList.remove('hidden'))
  if (!navigator.mediaDevices?.getUserMedia) error.classList.remove('hidden')

  capture.addEventListener('click', () => {
    const { base64, url } = frameToJpeg(video)
    stop()
    showPreview(base64, url)
  })
  el.querySelector('#btn-pick')!.addEventListener('click', () => file.click())
  file.addEventListener('change', async () => {
    const f = file.files?.[0]
    if (!f) return
    try {
      const { base64, url } = await fileToJpeg(f)
      stop()
      showPreview(base64, url)
    } catch {
      error.textContent = s.photoError
      error.classList.remove('hidden')
    }
  })
  el.querySelector('#btn-back')!.addEventListener('click', () => {
    stop()
    showConsent()
  })
}

function showPreview(base64: string, url: string): void {
  const s = t()
  const el = render(`
    ${header(s.previewTitle)}
    <div class="screen-body items-center justify-start gap-3">
      <div class="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-black">
        <img src="${url}" class="h-full w-full object-cover" style="transform: scaleX(-1);" alt="" />
      </div>
      <div class="flex w-full gap-3">
        <button id="btn-retake" class="btn-secondary flex-1">${esc(s.retake)}</button>
        <button id="btn-ok" class="btn-primary flex-1">${esc(s.photoOk)}</button>
      </div>
    </div>`)
  el.querySelector('#btn-retake')!.addEventListener('click', showCamera)
  el.querySelector('#btn-ok')!.addEventListener('click', () => {
    state.photo = base64
    showCharacter()
  })
}
