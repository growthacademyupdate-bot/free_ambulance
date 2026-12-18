import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Loading, StatusBadge } from "@/components/common";
import { ActionButton, FormDialog } from "@/components/dash/dialogs";
import { supabase } from "@/integrations/supabase/client";
import { errorText, field, unwrap } from "@/lib/db";
import { fmtDate, type Tables } from "@/lib/format";

type EntityType = "hospital" | "provider" | "ambulance" | "driver";
type Doc = Tables<"documents">;

async function openDocument(path: string) {
  const { data, error } = await supabase.storage.from("documents").createSignedUrl(path, 120);
  if (error || !data) {
    toast.error("This document could not be opened.");
    return;
  }
  window.open(data.signedUrl, "_blank", "noopener,noreferrer");
}

function UploadButton({
  userId,
  entityType,
  entityId,
  docType,
}: {
  userId: string;
  entityType: EntityType;
  entityId: string;
  docType: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("The file is larger than 10 MB.");
      return;
    }
    setBusy(true);
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
      const path = `${userId}/${entityType}/${entityId}/${crypto.randomUUID()}-${safe}`;
      const up = await supabase.storage.from("documents").upload(path, file, { contentType: file.type });
      if (up.error) throw new Error(up.error.message);
      unwrap(
        await supabase.from("documents").insert({
          owner_id: userId,
          entity_type: entityType,
          entity_id: entityId,
          doc_type: docType,
          file_path: path,
          file_name: file.name.slice(0, 200),
        }),
      );
      toast.success(`${docType} uploaded`);
      await qc.invalidateQueries();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        aria-label={`Upload ${docType}`}
        onChange={(e) => void upload(e.target.files?.[0])}
      />
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload
      </Button>
    </>
  );
}

function DocRow({ doc, admin }: { doc: Doc; admin: boolean }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm">
      <div className="min-w-0">
        <p className="truncate font-medium">{admin ? `${doc.doc_type}: ${doc.file_name}` : doc.file_name}</p>
        <p className="text-xs text-muted-foreground">
          Uploaded {fmtDate(doc.created_at)}
          {doc.review_note ? ` · ${doc.review_note}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <StatusBadge status={doc.status} />
        <Button type="button" size="sm" variant="ghost" onClick={() => void openDocument(doc.file_path)}>
          <ExternalLink className="size-4" /> View
        </Button>
        {admin ? (
          <>
            {doc.status !== "verified" ? (
              <ActionButton
                success="Document verified"
                onAction={async () =>
                  unwrap(await supabase.rpc("admin_set_status", { p_entity: "document", p_id: doc.id, p_status: "verified" }))
                }
              >
                Verify
              </ActionButton>
            ) : null}
            {doc.status !== "rejected" ? (
              <FormDialog
                trigger="Reject"
                title="Reject this document"
                submitLabel="Reject"
                success="Document rejected"
                onSubmit={async (f) =>
                  unwrap(
                    await supabase.rpc("admin_set_status", {
                      p_entity: "document",
                      p_id: doc.id,
                      p_status: "rejected",
                      p_reason: field(f, "reason"),
                    }),
                  )
                }
              >
                <Field label="Reason" name="reason" required textarea maxLength={500} />
              </FormDialog>
            ) : null}
          </>
        ) : doc.status !== "verified" ? (
          <ActionButton
            variant="ghost"
            confirm="Remove this document?"
            onAction={async () => {
              unwrap(await supabase.from("documents").delete().eq("id", doc.id));
              await supabase.storage.from("documents").remove([doc.file_path]);
            }}
          >
            <Trash2 className="size-4" />
            <span className="sr-only">Remove</span>
          </ActionButton>
        ) : null}
      </div>
    </li>
  );
}

/** Documents of one hospital, provider, ambulance or driver. Owners upload; the Super Admin reviews. */
export function DocumentsPanel({
  entityType,
  entityId,
  docTypes,
  userId,
  admin = false,
}: {
  entityType: EntityType;
  entityId: string;
  docTypes: string[];
  userId: string;
  admin?: boolean;
}) {
  const docs = useQuery({
    queryKey: ["documents", entityType, entityId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("documents")
          .select("*")
          .eq("entity_type", entityType)
          .eq("entity_id", entityId)
          .order("created_at"),
      ),
  });
  const list = docs.data;
  if (!list) return <Loading />;

  if (admin) {
    return list.length === 0 ? (
      <p className="text-sm text-muted-foreground">No documents have been uploaded yet.</p>
    ) : (
      <ul className="space-y-2">
        {list.map((d) => (
          <DocRow key={d.id} doc={d} admin />
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-4">
      {docTypes.map((type) => {
        const mine = list.filter((d) => d.doc_type === type);
        return (
          <div key={type} className="rounded-xl border p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">{type}</p>
              <UploadButton userId={userId} entityType={entityType} entityId={entityId} docType={type} />
            </div>
            {mine.length ? (
              <ul className="mt-3 space-y-2">
                {mine.map((d) => (
                  <DocRow key={d.id} doc={d} admin={false} />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">Not uploaded yet. PDF or image, up to 10 MB.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
