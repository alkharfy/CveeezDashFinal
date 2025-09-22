// /home/user/studio/src/app/api/create-task/route.ts
import { NextResponse } from "next/server";

/** ========= Env ========= */
const AIRTABLE_TOKEN = process.env.AIRTABLE_TOKEN!;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID!;
const AIRTABLE_TABLE_ID = process.env.AIRTABLE_TABLE_ID!;
const AIRTABLE_ATTACHMENTS_FIELD =
  process.env.AIRTABLE_ATTACHMENTS_FIELD || "attachmentUrls";

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME!;
const CLOUDINARY_UPLOAD_PRESET =
  process.env.CLOUDINARY_UPLOAD_PRESET || process.env.CLOUDINARY_UNSIGNED_PRESET || "";

/** ========= Helpers ========= */
function assertEnv() {
  const miss: string[] = [];
  if (!AIRTABLE_TOKEN) miss.push("AIRTABLE_TOKEN");
  if (!AIRTABLE_BASE_ID) miss.push("AIRTABLE_BASE_ID");
  if (!AIRTABLE_TABLE_ID) miss.push("AIRTABLE_TABLE_ID");
  if (!CLOUDINARY_CLOUD_NAME) miss.push("CLOUDINARY_CLOUD_NAME");
  if (!CLOUDINARY_UPLOAD_PRESET) miss.push("CLOUDINARY_UPLOAD_PRESET");
  if (miss.length) {
    throw new Error("Missing env vars: " + miss.join(", "));
  }
}

const pickNonEmpty = (obj: Record<string, any>) =>
  Object.fromEntries(
    Object.entries(obj).filter(
      ([, v]) =>
        v !== undefined &&
        v !== null &&
        !(typeof v === "string" && v.trim() === "")
    )
  );

/** Cloudinary single upload */
async function uploadToCloudinary(file: File, folder?: string) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  if (folder) fd.append("folder", folder);

  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;
  const res = await fetch(url, { method: "POST", body: fd });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Cloudinary upload error ${res.status}: ${t}`);
  }
  return (await res.json()) as {
    secure_url?: string;
    url?: string;
    original_filename?: string;
    public_id?: string;
    resource_type?: string;
    bytes?: number;
  };
}

/** Upload multiple (supports array of File | Blob | string, but only File is uploaded) */
async function uploadGroup(entries: any[], folder: string) {
  const files = entries.filter((x): x is File => x instanceof File);
  const out = [];
  for (const f of files) {
    const up = await uploadToCloudinary(f, folder);
    out.push(up);
  }
  return out;
}

/** ========= Main Handler ========= */

export async function POST(req: Request) {
  try {
    assertEnv();

    const ct = req.headers.get("content-type") || "";
    let formData: FormData | null = null;
    let payload: any = {};

    if (ct.includes("multipart/form-data")) {
      formData = await req.formData();
    } else {
      // JSON fallback (useful for testing)
      payload = await req.json().catch(() => ({}));
    }

    const get = (k: string) => {
      if (!formData) return String(payload?.[k] ?? "").trim();
      return String(formData.get(k) ?? "").trim();
    };
    const getAll = (k: string) => (formData ? formData.getAll(k) : ([] as any[]));
    const getJSON = (k: string) => {
      try {
        const raw = get(k);
        if (!raw) return undefined;
        return JSON.parse(raw);
      } catch {
        return undefined;
      }
    };

    /** ====== Base textual fields ====== */
    const fieldsRaw: Record<string, any> = {
      // name: prefer clientName, fallback to fullName
      clientName: get("clientName") || get("fullName"),

      phone: get("phone"),
      whatsapp: get("whatsapp"),
      email: get("email"),
      address: get("address"),
      jobTitle: get("jobTitle"),

      notes: get("notes"),
      education: get("education"),
      skillsText: get("skillsText"),
      experienceText: get("experienceText"),

      paymentMethod: get("paymentMethod"),
      currency: get("currency") || "EGP",
      status: "new",

      taskDate: get("taskDate"),
      assignDesigner: get("assignDesigner"),
      assignModerator: get("assignModerator"),

      // amounts (Airtable يقبل رقم/نص؛ نحاول تحويل لأرقام لو موجود)
      totalAmount:
        get("totalAmount") !== "" ? Number(get("totalAmount")) : undefined,
      paidAmount:
        get("paidAmount") !== "" ? Number(get("paidAmount")) : undefined,
    };

    
    /** ====== Handle Multiple Services (up to 5) ====== */
    const services = getJSON("services"); // Expects an array like [{type, language, delivery, notes}, ...]
    if (Array.isArray(services)) {
        // Main service fields (legacy support, maps from the first service)
        if(services[0]) {
            fieldsRaw.service = services[0].type;
            fieldsRaw.language = services[0].language;
            fieldsRaw.deliveryDuration = services[0].delivery;
        }

        // Numbered service fields for Airtable
        services.slice(0, 5).forEach((service, index) => {
            const i = index + 1;
            fieldsRaw[`service${i}_type`] = service.type;
            fieldsRaw[`service${i}_language`] = service.language;
            fieldsRaw[`service${i}_delivery`] = service.delivery;
            if(service.notes) {
              fieldsRaw[`service${i}_notes`] = service.notes;
            }
        });
    }


    /** ====== Upload attachments (if multipart) ====== */
    let attachmentUrls: { url: string }[] = [];
    if (formData) {
      const cvUploads = await uploadGroup(getAll("cvOld"), "tasks/cv");
      const certUploads = await uploadGroup(
        getAll("certificates"),
        "tasks/certificates"
      );
      const imgUploads = await uploadGroup(getAll("images"), "tasks/images");
      const pay1Uploads = await uploadGroup(getAll("payment1"), "tasks/payments");
      const pay2Uploads = await uploadGroup(getAll("payment2"), "tasks/payments");

      const all = [
        ...cvUploads,
        ...certUploads,
        ...imgUploads,
        ...pay1Uploads,
        ...pay2Uploads,
      ];
      attachmentUrls = all
        .map((u) => u.secure_url || u.url)
        .filter(Boolean)
        .map((url) => ({ url: String(url) }));
    } else if (Array.isArray(payload?.attachments)) {
      // JSON fallback: payload.attachments = ["https://...", ...]
      attachmentUrls = payload.attachments
        .filter((x: any) => typeof x === "string" && x)
        .map((url: string) => ({ url }));
    }

    /** ====== Compose Airtable fields ====== */
    const fields: Record<string, unknown> = {
      ...pickNonEmpty(fieldsRaw),
      ...(attachmentUrls.length ? { [AIRTABLE_ATTACHMENTS_FIELD]: attachmentUrls } : {}),
    };

    /** ====== Send to Airtable ====== */
    const airtableURL = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(
      AIRTABLE_TABLE_ID
    )}?typecast=true`;

    const res = await fetch(airtableURL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${AIRTABLE_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fields }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        `Airtable error ${res.status}: ${typeof data === "object" ? JSON.stringify(data) : String(data)}`
      );
    }

    return NextResponse.json({
      ok: true,
      airtableId: data?.id || null,
      attachments: attachmentUrls.length,
      sentFields: Object.keys(fields),
    });
  } catch (err: any) {
    console.error("API /api/create-task error:", err);
    return NextResponse.json(
      { ok: false, error: err?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
