import { getFirebaseAdmin } from "./firebase-admin";

const COLLECTION = "settings";

export async function getVisibleCalendarIds(): Promise<string[]> {
  const db = getFirebaseAdmin();
  const doc = await db.collection(COLLECTION).doc("calendars").get();
  if (!doc.exists) return [];
  return (doc.data()?.visible as string[]) ?? [];
}

export async function setVisibleCalendarIds(ids: string[]): Promise<void> {
  const db = getFirebaseAdmin();
  await db.collection(COLLECTION).doc("calendars").set({ visible: ids });
}

export async function getHiddenEventIds(): Promise<string[]> {
  const db = getFirebaseAdmin();
  const doc = await db.collection(COLLECTION).doc("events").get();
  if (!doc.exists) return [];
  return (doc.data()?.hidden as string[]) ?? [];
}

export async function setHiddenEventIds(ids: string[]): Promise<void> {
  const db = getFirebaseAdmin();
  await db.collection(COLLECTION).doc("events").set({ hidden: ids });
}

export async function patchHiddenEventIds(patch: {
  add?: string[];
  remove?: string[];
}): Promise<string[]> {
  const db = getFirebaseAdmin();
  const ref = db.collection(COLLECTION).doc("events");
  const add = patch.add?.filter(Boolean) ?? [];
  const remove = patch.remove?.filter(Boolean) ?? [];
  if (!add.length && !remove.length) {
    const doc = await ref.get();
    return (doc.data()?.hidden as string[]) ?? [];
  }
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const current: string[] = (snap.data()?.hidden as string[]) ?? [];
    const set = new Set(current);
    for (const id of remove) set.delete(id);
    for (const id of add) set.add(id);
    const next = [...set];
    tx.set(ref, { hidden: next }, { merge: true });
    return next;
  });
}
