
type PlaceholderPageProps = {
  title: string
  description: string
}

function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <main className="flex-1 p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">
          {title}
        </h2>

        <p className="mt-2 text-slate-500">
          {description}
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <h3 className="text-lg font-semibold text-slate-700">
          Coming soon
        </h3>

        <p className="mt-2 text-slate-500">
          This page is under development.
        </p>
      </div>
    </main>
  )
}

export default PlaceholderPage
