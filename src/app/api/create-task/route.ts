import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    ok: true,
    env: {
      AIRTABLE_PAT: !!process.env.AIRTABLE_PAT,
      AIRTABLE_BASE_ID: !!process.env.AIRTABLE_BASE_ID,
      AIRTABLE_TABLE_ID: !!process.env.AIRTABLE_TABLE_ID,
      CLOUDINARY_CLOUD_NAME: !!process.env.CLOUDINARY_CLOUD_NAME,
      CLOUDINARY_UPLOAD_PRESET: !!process.env.CLOUDINARY_UPLOAD_PRESET,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();

    const clientName = String(form.get("clientName") ?? "");
    const phone = String(form.get("phone") ?? "");
    const service = String(form.get("service") ?? "");
    const language = String(form.get("language") ?? "");
    const deliveryDuration = String(form.get("deliveryDuration") ?? "");
    const paymentMethod = String(form.get("paymentMethod") ?? "");
    const notes = String(form.get("notes") ?? "");
    const files = form.getAll("files") as File[];

    if (!clientName || !phone || !service || !language || !deliveryDuration || !paymentMethod) {
      return NextResponse.json({ ok: false, error: "Missing required fields." }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET!;
    if (!cloudName || !uploadPreset) {
      return NextResponse.json({ ok: false, error: "Missing Cloudinary env vars." }, { status: 500 });
    }

    const attachmentUrls: { url: string; filename?: string }[] = [];

    for (const f of files) {
      const isPdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
      const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${isPdf ? "raw" : "auto"}/upload`;

      const body = new FormData();
      body.append("file", f, f.name);
      body.append("upload_preset", uploadPreset); // unsigned preset
      
      const up = await fetch(endpoint, { method: "POST", body });
      const raw = await up.text();
      let payload: any;
      try { payload = JSON.parse(raw); } catch { payload = { raw }; }

      if (!up.ok || !payload?.secure_url) {
        return NextResponse.json(
          { ok: false, error: "Cloudinary upload failed", cloudinary: payload },
          { status: 502 }
        );
      }

      attachmentUrls.push({
        url: String(payload.secure_url).trim(),
        filename: f.name,
      });
    }

    const baseId = process.env.AIRTABLE_BASE_ID!;
    const tableId = process.env.AIRTABLE_TABLE_ID!;
    const pat = process.env.AIRTABLE_PAT!;
    if (!baseId || !tableId || !pat) {
      return NextResponse.json({ ok: false, error: "Missing Airtable env vars." }, { status: 500 });
    }

    const airtablePayload = {
      typecast: true,
      records: [
        {
          fields: {
            "fldCNBmHIHMz86S59": clientName,        
            "fldiZFyxxoSDaXxaJ": phone,             
            "fldFOLVVbt9X4TOH1": attachmentUrls,    
            "fldmRbV8PxUvg5UIU": notes,             
            "fld0IBGiqkjMiA5tM": service,           
            "fldVHr9OPuAEYse97": language,          
            "fldZBezqR7ALxDfcz": deliveryDuration,  
            "fldDtBfB3ELG9wqUO": paymentMethod,     
            "fldnm3POukslNS1Rm": "جديدة",           
          },
        },
      ],
    };

    const at = await fetch(`https://api.airtable.com/v0/${baseId}/${tableId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${pat}`, "Content-Type": "application/json" },
      body: JSON.stringify(airtablePayload),
    });

    const atText = await at.text();
    let atJson: any; try { atJson = JSON.parse(atText); } catch { atJson = { raw: atText }; }

    if (!at.ok) {
      const errorMessage = atJson?.error?.message ? `Airtable Error: ${atJson.error.message}` : at.statusText;
      return NextResponse.json(
        { ok: false, error: errorMessage, details: atJson },
        { status: at.status }
      );
    }

    return NextResponse.json({ ok: true, airtable: atJson }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "Unknown error" }, { status: 500 });
  }
}
