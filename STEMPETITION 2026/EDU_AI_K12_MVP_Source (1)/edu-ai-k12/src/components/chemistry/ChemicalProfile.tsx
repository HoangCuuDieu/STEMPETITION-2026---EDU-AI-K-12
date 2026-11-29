import data from "../../data/chemistry/profiles100.json";

export function ChemicalProfile({ id }: { id: string }) {
  const profile = (
    data.profiles as Record<
      string,
      { title: string; sections: { heading: string; text: string }[] }
    >
  )[id];
  if (!profile) return null;
  return (
    <div className="divide-y divide-emerald-100">
      <p className="px-4 pt-3 text-xs text-slate-500">{data.conventions}</p>
      {profile.sections.map((section) => (
        <section key={section.heading} className="p-4 space-y-2">
          <h4 className="text-sm font-bold text-teal-800">{section.heading}</h4>
          <p className="text-sm leading-relaxed text-slate-700">
            {section.text}
          </p>
        </section>
      ))}
    </div>
  );
}

export function ChemistryReference() {
  return (
    <article className="space-y-5 rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 sm:p-6">
      <h3 className="text-lg font-bold text-teal-900">
        VIII. Nguyên tố thành phần, lưu ý và nguồn tham khảo
      </h3>
      <p className="text-sm text-slate-600">{data.conventions}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="pb-3 text-left font-semibold">
            22 nguyên tố thành phần của thư viện
          </caption>
          <thead>
            <tr>
              {["Kí hiệu", "Nguyên tố", "Z", "Nguyên tử khối (u)"].map((h) => (
                <th
                  key={h}
                  className="border-b border-emerald-200 p-2 whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.elements.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) => (
                  <td key={i} className="border-b border-emerald-100 p-2">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="space-y-2">
        <h4 className="font-bold text-teal-900">Lưu ý khoa học</h4>
        {data.notes.map((note) => (
          <p key={note} className="text-sm leading-relaxed text-slate-700">
            {note}
          </p>
        ))}
      </section>
      <section className="space-y-2">
        <h4 className="font-bold text-teal-900">
          Nguồn tham khảo trong tài liệu
        </h4>
        {data.sources.map((source) => {
          const at = source.indexOf("https://");
          return (
            <p key={source} className="text-sm text-slate-700">
              {source.slice(0, at)}{" "}
              <a
                className="text-teal-700 underline break-all"
                href={source.slice(at)}
                target="_blank"
                rel="noreferrer"
              >
                Xem nguồn
              </a>
            </p>
          );
        })}
        <p className="text-xs leading-relaxed text-slate-500">{data.scope}</p>
      </section>
    </article>
  );
}
