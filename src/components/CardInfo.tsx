export default function CardInfo({title, value}:{title:string, value:any}){
  return (
    <div className="border p-4 rounded">
      <div className="text-sm">{title}</div>
      <div className="text-3xl">{value}</div>
    </div>
  )
}