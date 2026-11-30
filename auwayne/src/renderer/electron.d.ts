export {};

declare global {
  interface Window {
    electronAPI: {
      [method: string]: (...args: any[]) => Promise<any>;
      chatAI: (prompt: string) => Promise<string>;
      setAIKey: (key: string) => Promise<void>;
      getAIKey: () => Promise<string>;
      backupDatabase: () => Promise<boolean>;
      restoreDatabase: () => Promise<boolean>;
      exportData: () => Promise<unknown>;
    };
  }
}