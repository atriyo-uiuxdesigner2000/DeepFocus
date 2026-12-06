export function requestNotificationPermissionPolitely(): void {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    if (Notification.permission === 'default') {
      const result = Notification.requestPermission();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Ignore permission prompt errors in restricted contexts
        });
      }
    }
  } catch {
    // Ignore unsupported Notification APIs
  }
}

export function notifySessionComplete(mode: 'focus' | 'break'): void {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    if (Notification.permission !== 'granted') {
      return;
    }

    const message =
      mode === 'focus'
        ? 'Focus session complete! Time for a break.'
        : 'Break is over! Ready to focus?';

    const notification = new Notification(message, {
      tag: 'still-focus-timer',
    });

    notification.onclick = () => {
      try {
        window.focus();
        notification.close();
      } catch {
        // Ignore window focus restrictions
      }
    };
  } catch {
    // Ignore Notification constructor errors in restricted environments
  }
}
