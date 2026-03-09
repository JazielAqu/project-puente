import { useEffect, useRef } from 'react'

function CelebrationModal({ title, message, onClose, showConfetti = true }) {
    const canvasRef = useRef(null)

    useEffect(() => {
        if (!showConfetti) return
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        canvas.width = window.innerWidth
        canvas.height = window.innerHeight

        const pieces = Array.from({ length: 120 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            w: Math.random() * 12 + 6,
            h: Math.random() * 6 + 4,
            color: ['rgb(255,159,28)', 'rgb(46,196,182)', 'rgb(255,191,105)', 'rgb(203,243,240)'][Math.floor(Math.random() * 4)],
            rotation: Math.random() * 360,
            speed: Math.random() * 3 + 2,
            rotSpeed: Math.random() * 4 - 2,
        }))

        let animId
        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            pieces.forEach(p => {
                ctx.save()
                ctx.translate(p.x + p.w / 2, p.y + p.h / 2)
                ctx.rotate((p.rotation * Math.PI) / 180)
                ctx.fillStyle = p.color
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
                ctx.restore()
                p.y += p.speed
                p.rotation += p.rotSpeed
                if (p.y > canvas.height) p.y = -p.h
            })
            animId = requestAnimationFrame(draw)
        }
        draw()
        return () => cancelAnimationFrame(animId)
    }, [showConfetti])

    return (
        <div className="modal-overlay">
            {showConfetti && <canvas ref={canvasRef} className="confetti-canvas" />}
            <div className="modal-box">
                <button className="modal-close" onClick={onClose}>×</button>
                <h2>{title}</h2>
                {message && <p>{message}</p>}
                <button className="modal-continue-button" onClick={onClose}>
                    Continue
                </button>
            </div>
        </div>
    )
}

export default CelebrationModal