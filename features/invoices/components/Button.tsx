function Button({ children, variant = "outline", ...props }: any) {
  const base =
    "rounded-md px-4 py-2 text-sm font-medium transition cursor-pointer"

  const variants: any = {
    outline: "border bg-white text-slate-700 hover:bg-slate-100",
    primary: "bg-orange-500 text-white hover:bg-orange-600",
    dark: "bg-slate-900 text-white hover:bg-slate-800",
    link: "text-blue-500 hover:underline",
  }

  return <button className={`${base} ${variants[variant]}`} {...props} >{children}</button>
}
export default Button