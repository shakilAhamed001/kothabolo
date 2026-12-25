type Option<T> = { value: T; label: string; about?: string };

type Props<T> = {
  legend: string;
  name: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** A group of large options where exactly one is chosen. Works with the arrow keys. */
export function Choice<T extends string | number>(props: Props<T>) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{props.legend}</legend>
      <div className={`grid gap-2 ${props.className ?? ""}`}>
        {props.options.map(({ value, label, about }) => (
          <label
            key={value}
            className="flex min-h-12 cursor-pointer flex-col justify-center rounded-2xl border border-line bg-card px-4 py-2 transition-colors hover:border-primary has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-secondary"
          >
            <input
              type="radio"
              className="sr-only"
              name={props.name}
              checked={value === props.value}
              onChange={() => props.onChange(value)}
            />
            <span className="font-semibold">{label}</span>
            {about && <span className="text-base leading-snug text-ink/75">{about}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
