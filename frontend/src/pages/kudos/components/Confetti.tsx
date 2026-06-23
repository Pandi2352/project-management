import React, { useEffect, useRef } from 'react';

export const Confetti: React.FC<{ active: boolean; onClose: () => void }> = ({ active, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    // Set canvas dimensions to window size
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
      '#f43f5e', // rose-500
      '#ec4899', // pink-500
      '#d946ef', // fuchsia-500
      '#a855f7', // purple-500
      '#8b5cf6', // violet-500
      '#6366f1', // indigo-500
      '#3b82f6', // blue-500
      '#0ea5e9', // sky-500
      '#06b6d4', // cyan-500
      '#14b8a6', // teal-500
      '#10b981', // emerald-500
      '#22c55e', // green-500
      '#84cc16', // lime-500
      '#eab308', // yellow-500
      '#f97316', // orange-500
    ];

    interface Particle {
      x: number;
      y: number;
      size: number;
      color: string;
      speedX: number;
      speedY: number;
      rotation: number;
      rotationSpeed: number;
      opacity: number;
    }

    const particles: Particle[] = [];
    const count = 120;

    // Spawn particles in a fountain from the bottom-center area
    for (let i = 0; i < count; i++) {
      particles.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 120,
        y: canvas.height * 0.75 + (Math.random() - 0.5) * 40,
        size: Math.random() * 8 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: (Math.random() - 0.5) * 16,
        speedY: -Math.random() * 16 - 6,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 8,
        opacity: 1,
      });
    }

    let frame = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      particles.forEach((p) => {
        if (p.opacity <= 0) return;
        alive = true;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;

        // Draw rectangle particle
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();

        // Update physics
        p.x += p.speedX;
        p.y += p.speedY;
        p.speedY += 0.22; // gravity pull
        p.speedX *= 0.985; // drag deceleration
        p.rotation += p.rotationSpeed;

        // Start fading out when dropping below screen heights
        if (p.y > canvas.height * 0.9 || p.x < 0 || p.x > canvas.width) {
          p.opacity -= 0.025;
        }
      });

      frame++;
      // Stop rendering after 150 frames or when all particles have faded
      if (alive && frame < 150) {
        animationFrameId = requestAnimationFrame(draw);
      } else {
        onClose();
      }
    };

    draw();

    // Handle window resize dynamically
    const handleResize = () => {
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [active, onClose]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[9999] w-full h-full"
    />
  );
};
