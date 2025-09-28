export class TimerUtils {
  public static formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  public static getTimerColor(timeRemaining: number, totalTime: number): string {
    const percentage = (timeRemaining / totalTime) * 100;
    
    if (percentage > 50) {
      return '#52c41a'; // Green
    } else if (percentage > 25) {
      return '#faad14'; // Orange
    } else {
      return '#f5222d'; // Red
    }
  }

  public static createTimerInstance(
    duration: number,
    onTick: (timeRemaining: number) => void,
    onComplete: () => void
  ): {
    start: () => void;
    pause: () => void;
    resume: () => void;
    stop: () => void;
    getTimeRemaining: () => number;
  } {
    let timeRemaining = duration;
    let isRunning = false;
    let intervalId: number | null = null;

    const tick = () => {
      if (timeRemaining > 0) {
        timeRemaining--;
        onTick(timeRemaining);
        
        if (timeRemaining === 0) {
          stop();
          onComplete();
        }
      }
    };

    const start = () => {
      if (!isRunning && timeRemaining > 0) {
        isRunning = true;
        intervalId = setInterval(tick, 1000);
      }
    };

    const pause = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      isRunning = false;
    };

    const resume = () => {
      if (!isRunning && timeRemaining > 0) {
        start();
      }
    };

    const stop = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      isRunning = false;
      timeRemaining = 0;
    };

    const getTimeRemaining = () => timeRemaining;

    return {
      start,
      pause,
      resume,
      stop,
      getTimeRemaining,
    };
  }
}