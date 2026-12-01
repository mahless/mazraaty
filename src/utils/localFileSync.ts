const DB_NAME = 'farm_local_file_sync_db';
const STORE_NAME = 'file_handles';
const HANDLE_KEY = 'linked_backup_handle';

export interface LocalFileSyncResult {
  ok: boolean;
  fileName?: string;
  content?: string;
  reason?: 'unsupported' | 'iframe_blocked' | 'cancelled' | 'permission_denied' | 'error';
  message?: string;
}

export const isFileSystemAccessSupported = (): boolean => {
  return (
    typeof window !== 'undefined' &&
    'showSaveFilePicker' in window &&
    'showOpenFilePicker' in window
  );
};

const openSyncDb = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const saveFileHandleToDb = async (handle: FileSystemFileHandle): Promise<void> => {
  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(handle, HANDLE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch (e) {
    console.warn('Could not store file handle in IndexedDB:', e);
  }
};

export const getSavedFileHandle = async (): Promise<FileSystemFileHandle | null> => {
  try {
    const db = await openSyncDb();
    const handle = await new Promise<FileSystemFileHandle | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as FileSystemFileHandle) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return handle;
  } catch {
    return null;
  }
};

export const clearSavedFileHandle = async (): Promise<void> => {
  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(HANDLE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch (e) {
    console.warn('Could not clear file handle from IndexedDB:', e);
  }
};

export const verifyFilePermission = async (
  handle: FileSystemFileHandle,
  requestPermission: boolean
): Promise<boolean> => {
  try {
    const opts = { mode: 'readwrite' as const };
    const handleAny = handle as any;
    if (typeof handleAny.queryPermission === 'function') {
      const current = await handleAny.queryPermission(opts);
      if (current === 'granted') return true;
      if (requestPermission && typeof handleAny.requestPermission === 'function') {
        const requested = await handleAny.requestPermission(opts);
        return requested === 'granted';
      }
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

export const writeToLinkedFile = async (
  handle: FileSystemFileHandle,
  jsonContent: string
): Promise<boolean> => {
  try {
    const writable = await handle.createWritable();
    await writable.write(jsonContent);
    await writable.close();
    return true;
  } catch (e) {
    console.error('Failed to write to linked local file:', e);
    return false;
  }
};

const classifyPickerError = (err: any): LocalFileSyncResult => {
  if (err?.name === 'AbortError') {
    return { ok: false, reason: 'cancelled' };
  }
  if (err?.name === 'SecurityError') {
    return {
      ok: false,
      reason: 'iframe_blocked',
      message: 'المتصفح يمنع اختيار ملفات مباشرة داخل نافذة المعاينة المدمجة. افتح التطبيق في نافذة مستقلة أو استخدم الحفظ اليدوي.'
    };
  }
  return {
    ok: false,
    reason: 'error',
    message: 'تعذر ربط الملف المحلي. تأكد من استخدام متصفح يدعم حفظ الملفات مثل Chrome أو Edge.'
  };
};

export const pickAndLinkNewFile = async (
  initialJson: string,
  suggestedName: string
): Promise<{ result: LocalFileSyncResult; handle?: FileSystemFileHandle }> => {
  if (!isFileSystemAccessSupported()) {
    return {
      result: {
        ok: false,
        reason: 'unsupported',
        message: 'متصفحك الحالي لا يدعم الكتابة المباشرة على الملفات. يمكنك استخدام النسخ الاحتياطي اليدوي بالأسفل.'
      }
    };
  }

  try {
    const picker = (window as any).showSaveFilePicker;
    const handle: FileSystemFileHandle = await picker({
      suggestedName,
      types: [
        {
          description: 'ملف بيانات مزرعتي (JSON)',
          accept: { 'application/json': ['.json'] }
        }
      ]
    });

    const wrote = await writeToLinkedFile(handle, initialJson);
    if (!wrote) {
      return {
        result: {
          ok: false,
          reason: 'permission_denied',
          message: 'لم يتم منح صلاحية الكتابة على الملف.'
        }
      };
    }

    await saveFileHandleToDb(handle);
    return {
      handle,
      result: { ok: true, fileName: handle.name }
    };
  } catch (err) {
    return { result: classifyPickerError(err) };
  }
};

export const pickAndLinkExistingFile = async (): Promise<{
  result: LocalFileSyncResult;
  handle?: FileSystemFileHandle;
}> => {
  if (!isFileSystemAccessSupported()) {
    return {
      result: {
        ok: false,
        reason: 'unsupported',
        message: 'متصفحك الحالي لا يدعم ربط الملفات المباشر.'
      }
    };
  }

  try {
    const picker = (window as any).showOpenFilePicker;
    const [handle]: FileSystemFileHandle[] = await picker({
      multiple: false,
      types: [
        {
          description: 'ملف بيانات مزرعتي (JSON)',
          accept: { 'application/json': ['.json'] }
        }
      ]
    });

    const hasPerm = await verifyFilePermission(handle, true);
    if (!hasPerm) {
      return {
        result: {
          ok: false,
          reason: 'permission_denied',
          message: 'يلزم منح صلاحية التعديل على الملف للاستمرار.'
        }
      };
    }

    const file = await handle.getFile();
    const content = await file.text();
    await saveFileHandleToDb(handle);

    return {
      handle,
      result: { ok: true, fileName: handle.name, content }
    };
  } catch (err) {
    return { result: classifyPickerError(err) };
  }
};
