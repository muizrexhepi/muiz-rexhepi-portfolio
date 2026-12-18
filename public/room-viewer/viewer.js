async function openRoom() {
  const status = document.getElementById("status");
  const shareKey = window.location.hash.slice(1);
  if (!/^[A-Za-z0-9_-]{43}$/.test(shareKey)) {
    status.textContent = "Open the full room link you were sent.";
    return;
  }

  try {
    const rawKey = Uint8Array.from(atob(shareKey.replace(/-/g, "+").replace(/_/g, "/")), (character) =>
      character.charCodeAt(0)
    );
    const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
    const response = await fetch("room.bin");
    if (!response.ok) throw new Error("Room file unavailable");

    // The first 12 bytes hold the nonce. The rest is the ciphertext and authentication tag.
    const payload = new Uint8Array(await response.arrayBuffer());
    const html = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: payload.subarray(0, 12) },
      key,
      payload.subarray(12)
    );

    const room = document.createElement("iframe");
    room.title = "Interactive 3D room";
    room.setAttribute("sandbox", "allow-scripts");
    room.referrerPolicy = "no-referrer";
    room.srcdoc = new TextDecoder().decode(html);
    document.body.replaceChildren(room);
  } catch {
    status.textContent = "The room couldn’t open. Check that you have the full link and try again.";
  }
}

void openRoom();
