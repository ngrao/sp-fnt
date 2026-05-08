function LineRow({ index, description, quantity, unitPrice, lineTotal, tax, updateLineItemData, removeLineItem, errors }: any) {
  const e = errors || {};
  return (
    <>
      <tr>
        <td className="py-3 align-top">{index}</td>
        <td className="align-top">
          <input
            className={`w-full rounded-md border px-2 py-1 ${e.description ? 'border-red-500' : ''}`}
            onChange={(e) => updateLineItemData(index, 'description', e.target.value)}
            value={description}
          />
          {e.description && <p className="text-xs text-red-500 mt-0.5">{e.description}</p>}
        </td>
        <td className="align-top">
          <input className={`w-16 rounded-md border px-2 py-1 ${e.quantity ? 'border-red-500' : ''}`}
            onChange={(e) => updateLineItemData(index, 'quantity', e.target.value)}
            value={quantity}
          />
          {e.quantity && <p className="text-xs text-red-500 mt-0.5">{e.quantity}</p>}
        </td>
        <td className="align-top">
          <input
            className={`w-24 rounded-md border px-2 py-1 ${e.unitPrice ? 'border-red-500' : ''}`}
            onChange={(e) => updateLineItemData(index, 'unitPrice', e.target.value)}
            value={unitPrice}
          />
          {e.unitPrice && <p className="text-xs text-red-500 mt-0.5">{e.unitPrice}</p>}
        </td>
        <td className="align-top">
          <input
            className={`w-16 rounded-md border px-2 py-1 ${e.tax ? 'border-red-500' : ''}`}
            onChange={(e) => updateLineItemData(index, 'tax', e.target.value)}
            value={tax}
          />
          {e.tax && <p className="text-xs text-red-500 mt-0.5">{e.tax}</p>}
        </td>
        <td className="text-right font-medium align-top pt-2">{lineTotal}</td>
        <td className="text-center text-slate-400 align-top pt-2" onClick={() => removeLineItem(index)}>✕</td>
      </tr>
    </>
  )
}
export default LineRow
