function Select({ label, value, options, ...props }: any) {
  return (
    <div className="mb-3">
      <label className="text-xs text-slate-500">{label}</label>
      <select className="mt-1 w-full rounded-md border px-3 py-2 text-sm" {...props}>
        {
            options.map((optionv: any) => {
                return <option key={optionv.value} value={optionv.value} selected={optionv.value == value}>{optionv.label}</option>
            })
        }
      </select>
    </div>
  )
}

export default Select
