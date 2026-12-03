'use client'

import { useEffect, useRef } from 'react'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const BODY_PATH =
  'M170 58 C146 58 120 42 94 42 C56 42 30 64 22 98 C14 132 24 166 48 178 C70 189 92 174 104 152 C114 134 132 126 170 126 C208 126 226 134 236 152 C248 174 270 189 292 178 C316 166 326 132 318 98 C310 64 284 42 246 42 C220 42 194 58 170 58 Z'

export default function GameController() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const leftStickRef = useRef<SVGGElement>(null)
  const rightStickRef = useRef<SVGGElement>(null)
  const l2Ref = useRef<SVGGElement>(null)
  const r2Ref = useRef<SVGGElement>(null)
  const meterRef = useRef<SVGRectElement>(null)
  const glowRef = useRef<SVGEllipseElement>(null)
  const hitRef = useRef<SVGCircleElement>(null)
  const statusRef = useRef<HTMLSpanElement>(null)
  const readoutRef = useRef<HTMLDivElement>(null)
  const faceARef = useRef<SVGGElement>(null)
  const faceBRef = useRef<SVGGElement>(null)
  const faceXRef = useRef<SVGGElement>(null)
  const faceYRef = useRef<SVGGElement>(null)
  const faceRefs = [faceARef, faceBRef, faceXRef, faceYRef]
  const dragRef = useRef({ active: false, x: 0, y: 0 })
  const pointerRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const wrapper = wrapRef.current
    const hit = hitRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let raf = 0
    let pressTimer = 0
    let pressIndex = 0
    let pressedUntil = 0
    let hoverInteractive = false
    let lastY = window.scrollY
    let smoothScroll = 0
    let stickX = 0
    let stickY = 0
    let rightX = 0
    let rightY = 0
    let tilt = 0
    let lastStatus = ''
    let lastHot = false

    const setStatus = (text: string, hot: boolean) => {
      if (statusRef.current && text !== lastStatus) statusRef.current.textContent = text
      lastStatus = text
      if (readoutRef.current && hot !== lastHot) readoutRef.current.classList.toggle('is-hot', hot)
      lastHot = hot
    }

    const pressFace = () => {
      const target = faceRefs[pressIndex % faceRefs.length]?.current
      pressIndex += 1
      pressedUntil = performance.now() + 220
      if (!target) return
      const cap = target.querySelector('.gc-face-cap') as SVGElement | null
      target.setAttribute('transform', 'translate(0 2.5)')
      if (cap) cap.style.fill = 'var(--color-accent)'
      window.clearTimeout(pressTimer)
      pressTimer = window.setTimeout(() => {
        target.setAttribute('transform', 'translate(0 0)')
        if (cap) cap.style.removeProperty('fill')
      }, 170)
    }

    const onPointerMove = (event: PointerEvent) => {
      pointerRef.current.x = (event.clientX / window.innerWidth - 0.5) * 2
      pointerRef.current.y = (event.clientY / window.innerHeight - 0.5) * 2
    }

    const onMouseOver = (event: MouseEvent) => {
      const target = event.target as Element | null
      hoverInteractive = !!(
        target &&
        target.closest &&
        target.closest('a, button, [data-project-card="true"]')
      )
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null
      if (target && target.closest && target.closest('.gc-stick-hit')) return
      pressFace()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.key === 'Escape') return
      pressFace()
    }

    const updateDrag = (clientX: number, clientY: number) => {
      if (!hit) return
      const rect = hit.getBoundingClientRect()
      const radius = Math.max(1, rect.width / 2)
      dragRef.current.x = clamp((clientX - (rect.left + radius)) / radius, -1, 1)
      dragRef.current.y = clamp((clientY - (rect.top + radius)) / radius, -1, 1)
    }

    const onStickDown = (event: PointerEvent) => {
      if (!hit) return
      dragRef.current.active = true
      hit.setPointerCapture(event.pointerId)
      hit.style.cursor = 'grabbing'
      updateDrag(event.clientX, event.clientY)
      event.preventDefault()
    }

    const onStickMove = (event: PointerEvent) => {
      if (!dragRef.current.active) return
      updateDrag(event.clientX, event.clientY)
      event.preventDefault()
    }

    const onStickUp = (event: PointerEvent) => {
      dragRef.current.active = false
      dragRef.current.x = 0
      dragRef.current.y = 0
      if (hit) {
        hit.style.cursor = 'grab'
        if (hit.hasPointerCapture(event.pointerId)) hit.releasePointerCapture(event.pointerId)
      }
    }

    const loop = () => {
      const now = performance.now()
      const scrollY = window.scrollY
      const delta = scrollY - lastY
      lastY = scrollY

      const velocityTarget = clamp(delta / 30, -1, 1)
      smoothScroll += (velocityTarget - smoothScroll) * (reduceMotion ? 1 : 0.16)

      const drag = dragRef.current
      const damping = reduceMotion ? 1 : 0.2
      stickX += ((drag.active ? drag.x : 0) - stickX) * damping
      stickY += ((drag.active ? drag.y : smoothScroll) - stickY) * damping

      const rightTargetX = (reduceMotion ? 0 : pointerRef.current.x) * 0.55
      const rightTargetY = (reduceMotion ? 0 : pointerRef.current.y) * 0.55
      rightX += (rightTargetX - rightX) * 0.08
      rightY += (rightTargetY - rightY) * 0.08

      leftStickRef.current?.setAttribute('transform', `translate(${stickX * 9} ${stickY * 9})`)
      rightStickRef.current?.setAttribute('transform', `translate(${rightX * 6} ${rightY * 6})`)

      const pressDown = clamp(smoothScroll * 1.6, 0, 1)
      const pressUp = clamp(-smoothScroll * 1.6, 0, 1)
      r2Ref.current?.setAttribute('transform', `translate(0 ${pressDown * 5})`)
      l2Ref.current?.setAttribute('transform', `translate(0 ${pressUp * 5})`)

      const energy = Math.min(
        1,
        Math.max(Math.abs(smoothScroll), drag.active ? Math.hypot(drag.x, drag.y) : 0) * 1.5,
      )
      if (meterRef.current) {
        meterRef.current.setAttribute('transform', `scale(${Math.max(0.05, energy)} 1)`)
        meterRef.current.style.opacity = `${0.25 + energy * 0.75}`
      }
      if (glowRef.current) {
        glowRef.current.style.opacity = `${0.04 + energy * 0.16 + (hoverInteractive ? 0.06 : 0)}`
      }

      const tiltTarget = reduceMotion ? 0 : smoothScroll * 3
      tilt += (tiltTarget - tilt) * 0.1
      if (wrapper) {
        wrapper.style.transform = `translate3d(0, ${Math.abs(smoothScroll) * -2}px, 0) rotate(${tilt}deg)`
      }

      if (drag.active) {
        const amount = drag.y * 26
        if (Math.abs(amount) > 0.5) window.scrollBy(0, amount)
      }

      if (drag.active) setStatus('STICK', true)
      else if (now < pressedUntil) setStatus('PRESS', true)
      else if (smoothScroll > 0.08) setStatus('SCROLL \u25BC', false)
      else if (smoothScroll < -0.08) setStatus('SCROLL \u25B2', false)
      else if (hoverInteractive) setStatus('LINK', true)
      else setStatus('IDLE', false)

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)

    window.addEventListener('pointermove', onPointerMove)
    document.addEventListener('mouseover', onMouseOver)
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    hit?.addEventListener('pointerdown', onStickDown)
    hit?.addEventListener('pointermove', onStickMove)
    hit?.addEventListener('pointerup', onStickUp)
    hit?.addEventListener('pointercancel', onStickUp)
    hit?.addEventListener('lostpointercapture', onStickUp)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(pressTimer)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('mouseover', onMouseOver)
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      hit?.removeEventListener('pointerdown', onStickDown)
      hit?.removeEventListener('pointermove', onStickMove)
      hit?.removeEventListener('pointerup', onStickUp)
      hit?.removeEventListener('pointercancel', onStickUp)
      hit?.removeEventListener('lostpointercapture', onStickUp)
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      className="game-controller"
      role="img"
      aria-label="Interactive controller that reacts to scrolling and pointer movement"
    >
      <svg viewBox="0 0 340 212" aria-hidden="true">
        <defs>
          <linearGradient id="gc-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--color-bg-alt)' }} />
            <stop offset="55%" style={{ stopColor: 'var(--color-surface)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--color-bg)' }} />
          </linearGradient>
          <radialGradient id="gc-stick" cx="50%" cy="38%" r="70%">
            <stop offset="0%" style={{ stopColor: 'var(--color-surface)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--color-bg)' }} />
          </radialGradient>
          <filter id="gc-soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        <ellipse
          ref={glowRef}
          cx="170"
          cy="112"
          rx="152"
          ry="84"
          fill="var(--color-accent)"
          opacity="0.04"
          filter="url(#gc-soft)"
        />

        <g ref={l2Ref}>
          <rect
            x="58"
            y="18"
            width="66"
            height="18"
            rx="9"
            fill="var(--color-bg-alt)"
            stroke="var(--color-border)"
            strokeWidth="2"
          />
          <rect x="68" y="23" width="46" height="4" rx="2" fill="var(--color-accent)" opacity="0.35" />
        </g>
        <g ref={r2Ref}>
          <rect
            x="216"
            y="18"
            width="66"
            height="18"
            rx="9"
            fill="var(--color-bg-alt)"
            stroke="var(--color-border)"
            strokeWidth="2"
          />
          <rect x="226" y="23" width="46" height="4" rx="2" fill="var(--color-accent)" opacity="0.35" />
        </g>

        <rect
          x="78"
          y="33"
          width="60"
          height="13"
          rx="6.5"
          transform="rotate(-7 108 39)"
          fill="var(--color-surface)"
          stroke="var(--color-border)"
          strokeWidth="2"
        />
        <rect
          x="202"
          y="33"
          width="60"
          height="13"
          rx="6.5"
          transform="rotate(7 232 39)"
          fill="var(--color-surface)"
          stroke="var(--color-border)"
          strokeWidth="2"
        />

        <path d={BODY_PATH} fill="url(#gc-body)" stroke="var(--color-border)" strokeWidth="2.5" />
        <path
          d={BODY_PATH}
          fill="none"
          stroke="var(--color-accent)"
          strokeOpacity="0.14"
          strokeWidth="1"
          transform="translate(170 110) scale(0.965) translate(-170 -110)"
        />
        <path
          d="M34 104 C36 130 48 152 68 164"
          fill="none"
          stroke="var(--color-accent)"
          strokeOpacity="0.18"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M306 104 C304 130 292 152 272 164"
          fill="none"
          stroke="var(--color-accent)"
          strokeOpacity="0.18"
          strokeWidth="2"
          strokeLinecap="round"
        />

        <g transform="translate(96 98)">
          <circle r="27" fill="var(--color-bg)" stroke="var(--color-border)" strokeWidth="2" />
          <circle
            r="27"
            fill="none"
            stroke="var(--color-accent)"
            strokeOpacity="0.22"
            strokeWidth="1"
            strokeDasharray="3 7"
          />
          <g ref={leftStickRef}>
            <circle
              r="16.5"
              fill="url(#gc-stick)"
              stroke="var(--color-accent)"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            <circle r="10.5" fill="none" stroke="var(--color-border)" strokeWidth="1" />
            <line x1="-6" y1="0" x2="-2.5" y2="0" stroke="var(--color-text-muted)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="2.5" y1="0" x2="6" y2="0" stroke="var(--color-text-muted)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="0" y1="-6" x2="0" y2="-2.5" stroke="var(--color-text-muted)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="0" y1="2.5" x2="0" y2="6" stroke="var(--color-text-muted)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
            <circle r="2.2" fill="var(--color-accent)" fillOpacity="0.8" />
          </g>
          <circle
            ref={hitRef}
            r="33"
            fill="transparent"
            className="gc-stick-hit"
            data-lenis-prevent="true"
            style={{ pointerEvents: 'all', cursor: 'grab', touchAction: 'none' }}
          />
        </g>

        <g transform="translate(84 148)">
          <path
            d="M-4.5 -15 H4.5 V-4.5 H15 V4.5 H4.5 V15 H-4.5 V4.5 H-15 V-4.5 H-4.5 Z"
            fill="var(--color-bg-alt)"
            stroke="var(--color-border)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle r="2" fill="var(--color-accent)" fillOpacity="0.55" />
        </g>

        <g transform="translate(248 94)">
          <g ref={faceYRef}>
            <circle cx="0" cy="-20" r="11" fill="var(--color-bg)" stroke="var(--color-border)" strokeWidth="1.6" />
            <circle
              className="gc-face-cap"
              cx="0"
              cy="-20"
              r="7.8"
              fill="url(#gc-stick)"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <text x="0" y="-17.2" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="var(--color-text-muted)" fontFamily="'SF Mono', monospace">Y</text>
          </g>
          <g ref={faceBRef}>
            <circle cx="20" cy="0" r="11" fill="var(--color-bg)" stroke="var(--color-border)" strokeWidth="1.6" />
            <circle
              className="gc-face-cap"
              cx="20"
              cy="0"
              r="7.8"
              fill="url(#gc-stick)"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <text x="20" y="2.8" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="var(--color-text-muted)" fontFamily="'SF Mono', monospace">B</text>
          </g>
          <g ref={faceARef}>
            <circle cx="0" cy="20" r="11" fill="var(--color-bg)" stroke="var(--color-border)" strokeWidth="1.6" />
            <circle
              className="gc-face-cap"
              cx="0"
              cy="20"
              r="7.8"
              fill="url(#gc-stick)"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <text x="0" y="22.8" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="var(--color-text-muted)" fontFamily="'SF Mono', monospace">A</text>
          </g>
          <g ref={faceXRef}>
            <circle cx="-20" cy="0" r="11" fill="var(--color-bg)" stroke="var(--color-border)" strokeWidth="1.6" />
            <circle
              className="gc-face-cap"
              cx="-20"
              cy="0"
              r="7.8"
              fill="url(#gc-stick)"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <text x="-20" y="2.8" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="var(--color-text-muted)" fontFamily="'SF Mono', monospace">X</text>
          </g>
        </g>

        <g transform="translate(250 152)">
          <circle r="23" fill="var(--color-bg)" stroke="var(--color-border)" strokeWidth="2" />
          <g ref={rightStickRef}>
            <circle
              r="13.5"
              fill="url(#gc-stick)"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
              strokeWidth="1.5"
            />
            <circle r="8.5" fill="none" stroke="var(--color-border)" strokeWidth="1" />
            <circle r="2" fill="var(--color-accent)" fillOpacity="0.7" />
          </g>
        </g>

        <rect x="143" y="58" width="13" height="4.5" rx="2.25" fill="var(--color-text-muted)" opacity="0.5" />
        <rect x="184" y="58" width="13" height="4.5" rx="2.25" fill="var(--color-text-muted)" opacity="0.5" />

        <g transform="translate(170 78)">
          <rect x="-23" y="-2" width="46" height="4" rx="2" fill="var(--color-border)" />
          <rect
            ref={meterRef}
            x="-23"
            y="-2"
            width="46"
            height="4"
            rx="2"
            fill="var(--color-accent)"
            opacity="0.3"
          />
        </g>

        <text
          x="170"
          y="104"
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          letterSpacing="2.5"
          fill="var(--color-accent)"
          fillOpacity="0.6"
        >
          KR
        </text>
      </svg>

      <div ref={readoutRef} className="controller-readout" aria-hidden="true">
        <span className="controller-led" />
        <span ref={statusRef}>IDLE</span>
      </div>
    </div>
  )
}
