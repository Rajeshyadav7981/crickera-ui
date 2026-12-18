// React Native 0.88 removed InteractionManager. This keeps the same call shape:
// run the task once the current frame (and any running transition) has been handed off.
export const InteractionManager = {
  runAfterInteractions(task) {
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      setTimeout(() => { if (!cancelled && task) task(); }, 0);
    });
    return {
      cancel() {
        cancelled = true;
        cancelAnimationFrame(frame);
      },
    };
  },
};
