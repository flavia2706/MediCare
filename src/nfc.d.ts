declare class NDEFReader {
  scan(options?: { signal?: AbortSignal }): Promise<void>;
  addEventListener(type: 'reading', listener: (event: NDEFReadingEvent) => void): void;
  addEventListener(type: 'error', listener: () => void): void;
  addEventListener(type: 'readingerror', listener: () => void): void;
}

interface NDEFReadingEvent {
  serialNumber: string;
}

interface NDEFMessage {
  records: NDEFRecord[];
}

interface NDEFRecord {
  recordType: string;
  mediaType?: string;
  data: ArrayBuffer;
}

interface Window {
  NDEFReader: typeof NDEFReader;
}
