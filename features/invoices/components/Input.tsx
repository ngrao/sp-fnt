function Input({ label, ...props }: any) {
  return (
    <div>
      <label className="text-xs text-slate-500">{label}</label>
      <input
        {...props}
        className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
      />
    </div>
  )
}

export default Input