function attachMouseTrackingShadows() {
  document.querySelectorAll('.motion-card').forEach(card => {
    if (card.dataset.motionBound) return;
    card.dataset.motionBound = 'true';

    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const normX = (x / rect.width - 0.5) * 2;
      const normY = (y / rect.height - 0.5) * 2;

      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
      card.style.setProperty('--shadow-x', `${(-normX * 14).toFixed(1)}px`);
      card.style.setProperty('--shadow-y', `${(16 - normY * 8).toFixed(1)}px`);
    });

    card.addEventListener('mouseleave', () => {
      card.style.removeProperty('--shadow-x');
      card.style.removeProperty('--shadow-y');
    });
  });
}
