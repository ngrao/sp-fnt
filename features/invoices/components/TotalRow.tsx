function TotalRow({ label, value, bold }: any) {
  return (
    <div className={`flex justify-between ${bold && "font-semibold text-base"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}

export default TotalRow