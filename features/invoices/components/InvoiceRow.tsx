function InvoiceRow({ index, desc, total, tax, unitPrice, qty }: any) {
  return (
    <tr>
      <td className="py-3">{index}</td>
      <td>{desc}</td>
      <td className="text-center">{qty}</td>
      <td className="text-center">${unitPrice}</td>
      <td className="text-center">{tax}%</td>
      <td className="text-right">{total}</td>
    </tr>
  )
}

export default InvoiceRow