/* eslint-disable @typescript-eslint/no-explicit-any */

const esc = (s: string) => (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>");

const money = (v: any) => (v == null ? "" : String(v));

export function buildEmailHtml(args: {
  bodyHtml: string;

  address: string;
  jobTypes: string[];
  pdfTemplate: string;
  addressQuoteTo?: string;
  template?: "Standard" | "Detailed" | string;

  problemName: string;
  problemDescription: string;
  problemImages: string[];

  solutionName: string;
  method: string;
  additionalDetails: string;
  items: Array<any>;
  extras: Array<any>;

  // ✅ add this
  mode?: "email" | "pdf";
}) {
  const {
    bodyHtml,
    address,
    jobTypes,
    pdfTemplate,
    addressQuoteTo,
    template,
    problemName,
    problemDescription,
    problemImages,
    solutionName,
    method,
    additionalDetails,
    items,
    extras,
    mode = "email",
  } = args;

  const editorBlock = bodyHtml?.trim()
    ? `
      <div style="margin-top:12px;padding:12px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;">
        ${bodyHtml}
      </div>
    `
    : "";

  const jobTypeBadges =
    (jobTypes || []).length > 0
      ? jobTypes
          .map(
            (jt) => `
            <span style="display:inline-block;padding:6px 10px;margin:0 6px 6px 0;
              font-size:12px;line-height:12px;border-radius:999px;
              background:#eef2ff;color:#1e3a8a;border:1px solid #dbeafe;">
              ${esc(jt)}
            </span>`
          )
          .join("")
      : `<span style="color:#6b7280;">—</span>`;

  const section = (title: string, body: string) => `
    <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;padding:16px;margin-top:14px;">
      <div style="font-size:14px;font-weight:800;color:#111827;margin-bottom:10px;">${esc(title)}</div>
      ${body}
    </div>
  `;

  const imagesHtml =
    problemImages && problemImages.length
      ? `
      <div style="margin-top:12px;">
        <div style="font-weight:700;color:#111827;margin-bottom:8px;">Photos</div>
        <table role="presentation" style="border-collapse:collapse;">
          <tr>
            ${problemImages
              .slice(0, 4)
              .map(
                (src) => `
                <td style="padding:4px;">
                  <img src="${src}" width="160" height="160"
                    style="display:block;border-radius:10px;border:1px solid #e5e7eb;object-fit:cover;"
                    alt="Problem photo" />
                </td>`
              )
              .join("")}
          </tr>
        </table>
      </div>`
      : "";

  const itemsRows = (items || [])
    .map((it, idx) => {
      const rowBg = idx % 2 === 0 ? "#ffffff" : "#fafafa";
      return `
        <tr style="background:${rowBg};">
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;vertical-align:top;">
            <div style="font-weight:700;color:#111827;">${esc(it.name || "")}</div>
            ${it.description ? `<div style="color:#6b7280;font-size:12px;margin-top:4px;">${esc(it.description)}</div>` : ""}
          </td>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;white-space:nowrap;">
            ${esc(money(it.unitPrice))}
          </td>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;white-space:nowrap;">
            ${esc(money(it.hours))}
          </td>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;white-space:nowrap;">
            ${esc(money(it.cost))}
          </td>
        </tr>`;
    })
    .join("");

  const extrasHtml =
    extras && extras.length
      ? `
        <table role="presentation" style="width:100%;border-collapse:collapse;margin-top:6px;">
          ${extras
            .map(
              (ex) => `
              <tr>
                <td style="padding:8px;border-bottom:1px solid #e5e7eb;">
                  <span style="font-weight:600;color:#111827;">${esc(ex.name || "")}</span>
                </td>
                <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;color:#6b7280;white-space:nowrap;">
                  Qty: ${esc(ex.quantity || "1")}
                </td>
              </tr>
            `
            )
            .join("")}
        </table>`
      : `<div style="color:#6b7280;margin-top:6px;">No extras</div>`;

  // ✅ If PDF mode, use a normal document layout (no grey background, no email table wrapper)
  if (mode === "pdf") {
    return `
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            @page { margin: 12mm; }
            body { font-family: Arial, sans-serif; color: #111827; }
          </style>
        </head>
        <body>
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
            <div>
              <div style="font-size:20px;font-weight:800;">Quote details</div>
              <div style="margin-top:6px;color:#6b7280;font-size:12px;">Address: ${esc(address)}</div>
            </div>
            <div style="text-align:right;color:#6b7280;font-size:12px;">
              Template: <b style="color:#111827;">${esc(template || pdfTemplate || "—")}</b>
            </div>
          </div>

          ${editorBlock}

          ${section(
            "Quote",
            `
              <table role="presentation" style="width:100%;border-collapse:collapse;">
                ${
                  addressQuoteTo
                    ? `
                  <tr>
                    <td style="padding:6px 0;color:#6b7280;width:180px;">Address quote to</td>
                    <td style="padding:6px 0;font-weight:700;">${esc(addressQuoteTo)}</td>
                  </tr>`
                    : ""
                }
                <tr>
                  <td style="padding:6px 0;color:#6b7280;width:180px;">Address</td>
                  <td style="padding:6px 0;font-weight:700;">${esc(address)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;color:#6b7280;">Job type(s)</td>
                  <td style="padding:6px 0;">${jobTypeBadges}</td>
                </tr>
              </table>
            `
          )}

          ${section(
            "Problem",
            `
              <div style="margin-bottom:8px;">
                <div style="color:#6b7280;font-size:12px;">Name</div>
                <div style="font-weight:800;">${esc(problemName || "—")}</div>
              </div>
              <div style="margin-top:10px;">
                <div style="color:#6b7280;font-size:12px;">Description</div>
                <div style="margin-top:4px;line-height:1.6;">${esc(problemDescription || "—")}</div>
              </div>
              ${imagesHtml}
            `
          )}

          ${section(
            "Solution",
            `
              <div style="margin-bottom:10px;">
                <div style="color:#6b7280;font-size:12px;">Name</div>
                <div style="font-weight:800;">${esc(solutionName || "—")}</div>
              </div>
              <div style="margin-top:10px;">
                <div style="color:#6b7280;font-size:12px;">Method</div>
                <div style="margin-top:4px;line-height:1.6;">${esc(method || "—")}</div>
              </div>
              <div style="margin-top:10px;">
                <div style="color:#6b7280;font-size:12px;">Additional details</div>
                <div style="margin-top:4px;line-height:1.6;">${esc(additionalDetails || "—")}</div>
              </div>

              <div style="margin-top:14px;font-weight:800;">Items</div>
              <table role="presentation" style="width:100%;border-collapse:collapse;margin-top:8px;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
                <thead>
                  <tr style="background:#f9fafb;">
                    <th style="text-align:left;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">Item</th>
                    <th style="text-align:right;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">Unit</th>
                    <th style="text-align:right;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">Hours</th>
                    <th style="text-align:right;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsRows || `<tr><td colspan="4" style="padding:10px;color:#6b7280;">No items</td></tr>`}
                </tbody>
              </table>

              <div style="margin-top:14px;font-weight:800;">Extras</div>
              ${extrasHtml}
            `
          )}
        </body>
      </html>
    `;
  }

  // ✅ existing EMAIL mode (keep your original wrapper/table email layout)
  return `
    <div style="margin:0;padding:0;background:#f3f4f6;">
      <table role="presentation" style="width:100%;border-collapse:collapse;background:#f3f4f6;">
        <tr>
          <td align="center" style="padding:24px 12px;">
            <table role="presentation" style="width:100%;max-width:720px;border-collapse:collapse;">
              <tr>
                <td style="background:#111827;border-radius:16px 16px 0 0;padding:18px 20px;">
                  <div style="font-family:Arial,sans-serif;color:#ffffff;font-size:18px;font-weight:800;">
                    Quote details
                  </div>
                  <div style="font-family:Arial,sans-serif;color:#d1d5db;font-size:12px;margin-top:6px;">
                    Address: ${esc(address)}
                  </div>
                </td>
              </tr>

              <tr>
                <td style="background:#ffffff;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 16px 16px;padding:18px 20px;font-family:Arial,sans-serif;color:#111827;font-size:14px;">
                  <div style="color:#374151;line-height:1.6;">
                    Hi,<br/>
                    Please find the quote details below.
                  </div>

                  ${editorBlock}

                  ${section(
                    "Quote",
                    `
                      <table role="presentation" style="width:100%;border-collapse:collapse;">
                        ${
                          addressQuoteTo
                            ? `
                          <tr>
                            <td style="padding:6px 0;color:#6b7280;width:160px;">Address quote to</td>
                            <td style="padding:6px 0;font-weight:700;">${esc(addressQuoteTo)}</td>
                          </tr>`
                            : ""
                        }
                        <tr>
                          <td style="padding:6px 0;color:#6b7280;width:160px;">Address</td>
                          <td style="padding:6px 0;font-weight:700;">${esc(address)}</td>
                        </tr>
                        <tr>
                          <td style="padding:6px 0;color:#6b7280;">Job type(s)</td>
                          <td style="padding:6px 0;">${jobTypeBadges}</td>
                        </tr>
                        <tr>
                          <td style="padding:6px 0;color:#6b7280;">Template</td>
                          <td style="padding:6px 0;font-weight:600;">${esc(template || pdfTemplate || "—")}</td>
                        </tr>
                      </table>
                    `
                  )}

                  ${section(
                    "Problem",
                    `
                      <div style="margin-bottom:8px;">
                        <div style="color:#6b7280;font-size:12px;">Name</div>
                        <div style="font-weight:800;">${esc(problemName || "—")}</div>
                      </div>
                      <div style="margin-top:10px;">
                        <div style="color:#6b7280;font-size:12px;">Description</div>
                        <div style="margin-top:4px;line-height:1.6;">${esc(problemDescription || "—")}</div>
                      </div>
                      ${imagesHtml}
                    `
                  )}

                  ${section(
                    "Solution",
                    `
                      <div style="margin-bottom:10px;">
                        <div style="color:#6b7280;font-size:12px;">Name</div>
                        <div style="font-weight:800;">${esc(solutionName || "—")}</div>
                      </div>
                      <div style="margin-top:10px;">
                        <div style="color:#6b7280;font-size:12px;">Method</div>
                        <div style="margin-top:4px;line-height:1.6;">${esc(method || "—")}</div>
                      </div>
                      <div style="margin-top:10px;">
                        <div style="color:#6b7280;font-size:12px;">Additional details</div>
                        <div style="margin-top:4px;line-height:1.6;">${esc(additionalDetails || "—")}</div>
                      </div>
                      <div style="margin-top:14px;font-weight:800;">Items</div>
                      <table role="presentation" style="width:100%;border-collapse:collapse;margin-top:8px;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
                        <thead>
                          <tr style="background:#f9fafb;">
                            <th style="text-align:left;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">Item</th>
                            <th style="text-align:right;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">Unit</th>
                            <th style="text-align:right;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">Hours</th>
                            <th style="text-align:right;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">Cost</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${itemsRows || `<tr><td colspan="4" style="padding:10px;color:#6b7280;">No items</td></tr>`}
                        </tbody>
                      </table>
                      <div style="margin-top:14px;font-weight:800;">Extras</div>
                      ${extrasHtml}
                    `
                  )}

                  <div style="margin-top:18px;color:#374151;line-height:1.6;">
                    Thanks,<br/>
                    <span style="font-weight:700;">Team</span>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  `;
}
