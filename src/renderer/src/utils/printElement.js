/**
 * Print a specific DOM element cleanly inside an isolated hidden iframe
 * so Electron never prints the Sidebar, Topbar, or underlying clipped modals.
 */
export function printElementById(elementId, { title = 'Document', pageSize = 'A4' } = {}) {
  const el = document.getElementById(elementId)
  if (!el) {
    window.print()
    return
  }

  const pageCss =
    pageSize === 'THERMAL'
      ? '@page { size: 80mm auto; margin: 3mm; }'
      : pageSize === 'A5'
      ? '@page { size: A5 portrait; margin: 8mm; }'
      : '@page { size: A4 portrait; margin: 10mm; }'

  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map((node) => node.outerHTML)
    .join('\n')

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    window.print()
    return
  }

  doc.open()
  doc.write(`<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    ${styles}
    <style>
      ${pageCss}
      html, body {
        background: #ffffff !important;
        margin: 0 !important;
        padding: 0 !important;
        height: auto !important;
        overflow: visible !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      #${elementId} {
        max-height: none !important;
        overflow: visible !important;
        width: 100% !important;
        box-shadow: none !important;
      }
    </style>
  </head>
  <body>
    ${el.outerHTML}
  </body>
</html>`)
  doc.close()

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
      }, 1000)
    }
  }

  setTimeout(triggerPrint, 250)
}
