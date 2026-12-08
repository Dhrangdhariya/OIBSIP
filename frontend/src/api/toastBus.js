let idCounter = 0;
const listeners = new Set();

function publish(toast) {
  const withId = { id: ++idCounter, duration: 4000, type: "info", ...toast };
  listeners.forEach((fn) => fn(withId));
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const toastBus = {
  subscribe,
  info: (message) => publish({ type: "info", message }),
  success: (message) => publish({ type: "success", message }),
  error: (message) => publish({ type: "error", message, duration: 6000 }),
};

export default toastBus;
