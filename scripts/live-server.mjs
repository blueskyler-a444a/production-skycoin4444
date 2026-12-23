export async function liveServerAvailable(base) {
  try {
    const response = await fetch(`${base}/api/live`, { redirect: "manual" });
    return response.ok;
  } catch {
    return false;
  }
}
