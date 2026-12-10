export {};

declare global {
  type ScriptRunner = {
    withSuccessHandler<T>(handler: (value: T) => void): ScriptRunner;
    withFailureHandler(handler: (error: unknown) => void): ScriptRunner;
  } & Record<string, (...args: unknown[]) => void>;

  interface Window {
    google?: {
      script?: {
        run?: ScriptRunner;
      };
    };
  }
}
