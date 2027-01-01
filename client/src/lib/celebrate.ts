import confetti from 'canvas-confetti';

// A quick burst for genuine milestones (an import landing, budgets applied).
export function celebrate() {
  confetti({
    particleCount: 70,
    spread: 65,
    startVelocity: 32,
    origin: { y: 0.7 },
    colors: ['#ff5a1f', '#ffb21a', '#ff6fa8', '#19b36b', '#3b82f6'],
    disableForReducedMotion: true,
  });
}
