export type UploadPurpose =
  | 'product_image'
  | 'verification_doc'
  | 'walkthrough_video'
  | 'rfq_reference'
  | 'message_attachment'
  | 'avatar';

export async function uploadViaTicket(
  file: File,
  purpose: UploadPurpose
): Promise<{ fileId: string; storagePath: string }> {
  const ticketRes = await fetch('/api/bff/uploads/tickets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      purpose,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    }),
  });
  const ticketData = await ticketRes.json().catch(() => ({}));
  if (!ticketRes.ok || !ticketData.ticket) {
    throw new Error(ticketData.error || 'Could not obtain upload ticket');
  }

  const formData = new FormData();
  formData.append('file', file);

  const uploadUrl =
    ticketData.uploadUrl ||
    `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/uploads`;

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: { 'X-Upload-Ticket': ticketData.ticket },
    body: formData,
  });
  const uploadData = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !uploadData.fileId) {
    throw new Error(uploadData.error || 'File upload failed');
  }

  return { fileId: uploadData.fileId, storagePath: uploadData.storagePath };
}
