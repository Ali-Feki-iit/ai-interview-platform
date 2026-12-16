import {
  FaceLandmarker,
  FilesetResolver,
  type Matrix,
} from "@mediapipe/tasks-vision"

// Self-hosted under frontend/public/mediapipe/ (copied from
// node_modules/@mediapipe/tasks-vision/wasm/ + Google's model bucket) so
// the interview page never depends on reaching an external CDN mid-session.
const WASM_BASE_PATH = "/mediapipe/wasm"
const MODEL_ASSET_PATH = "/mediapipe/face_landmarker.task"

// How often we run inference on the live video feed. detectForVideo() runs
// synchronously on the main thread, so this also bounds how often the
// browser can be blocked for a few ms — 250ms is enough to catch a
// sustained gaze-away without any noticeable UI impact.
const SAMPLE_INTERVAL_MS = 250

export type HeadPoseSample = {
  yaw: number
  pitch: number
}

let landmarker: FaceLandmarker | null = null
let intervalId: number | null = null
let starting = false

/**
 * Decomposes MediaPipe's 4x4 facial transformation matrix (column-major,
 * 16 values) into yaw/pitch Euler angles in degrees. This is the
 * officially supported way to read head pose off FaceLandmarker — the
 * matrix itself is derived from the 468 face landmarks internally, which
 * avoids re-implementing a manual solvePnP in the browser.
 *
 * Sign convention — MUST match backend/app/services/security_alert_service.py:
 *   - yaw   > 0  => head turned to the candidate's right
 *   - pitch > 0  => head tilted down (looking down)
 *
 * These signs follow MediaPipe's documented right-handed camera space, but
 * head-pose sign conventions are a common source of bugs. Verify against a
 * real face before trusting the thresholds in production: look down and
 * confirm `pitch` goes positive. If it's inverted, flip the sign here
 * (not in the backend, which stays a pure numeric threshold check).
 */
function matrixToYawPitch(matrix: Matrix): HeadPoseSample {
  const d = matrix.data // d[col * 4 + row]

  const m20 = d[2]
  const m21 = d[6]
  const m22 = d[10]

  const yawRad = Math.asin(Math.max(-1, Math.min(1, m20)))
  const pitchRad = Math.atan2(-m21, m22)

  return {
    yaw: (yawRad * 180) / Math.PI,
    pitch: (pitchRad * 180) / Math.PI,
  }
}

async function createLandmarker(): Promise<FaceLandmarker> {
  const filesetResolver = await FilesetResolver.forVisionTasks(WASM_BASE_PATH)

  return FaceLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath: MODEL_ASSET_PATH,
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numFaces: 1,
    outputFaceBlendshapes: false,
    outputFacialTransformationMatrixes: true,
  })
}

/**
 * Starts sampling head pose from the given <video> element every
 * SAMPLE_INTERVAL_MS, calling onSample(...) with the latest yaw/pitch
 * whenever a face is detected. Loads a fresh FaceLandmarker instance on
 * first call (one load per "session") — pair with stopHeadPoseTracking()
 * to release it.
 *
 * Safe to call multiple times: a second call while already running (or
 * still loading) is a no-op. Fails soft — if the model can't load (no
 * WebGL/GPU delegate, offline, etc.) the error is logged and tracking
 * simply never starts; it never throws into the caller.
 */
export function startHeadPoseTracking(
  videoEl: HTMLVideoElement,
  onSample: (sample: HeadPoseSample) => void
): void {
  if (landmarker || starting) return

  starting = true

  createLandmarker()
    .then((created) => {
      // stopHeadPoseTracking() may have been called while the model was
      // still loading — don't leak an instance nobody wants anymore.
      if (!starting) {
        created.close()
        return
      }

      landmarker = created
      starting = false

      intervalId = window.setInterval(() => {
        if (!landmarker) return
        if (videoEl.readyState < 2 || videoEl.videoWidth === 0) return

        try {
          const result = landmarker.detectForVideo(videoEl, performance.now())
          const matrix = result.facialTransformationMatrixes?.[0]

          if (matrix) {
            onSample(matrixToYawPitch(matrix))
          }
        } catch (err) {
          console.error("Head pose detection failed:", err)
        }
      }, SAMPLE_INTERVAL_MS)
    })
    .catch((err) => {
      starting = false
      console.error("Failed to load MediaPipe FaceLandmarker:", err)
    })
}

/**
 * Stops sampling and releases the FaceLandmarker instance. Safe to call
 * even if tracking never started or is still loading.
 */
export function stopHeadPoseTracking(): void {
  starting = false

  if (intervalId !== null) {
    window.clearInterval(intervalId)
    intervalId = null
  }

  if (landmarker) {
    landmarker.close()
    landmarker = null
  }
}
