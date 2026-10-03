import React, { useState } from 'react';

interface ChangeYearProps {
  onChange: (year: number) => void;
}

/** Escape hatch after the flip: score the round with a year the players enter. */
const ChangeYear: React.FC<ChangeYearProps> = ({ onChange }) => {
  const [value, setValue] = useState<string>('');
  const valid = /^[12]\d{3}$/.test(value);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid) return;

    onChange(Number(value));
    setValue('');
  };

  return (
    <form className="flex justify-center items-center gap-2 mt-6" onSubmit={handleSubmit}>
      <input
        type="text"
        inputMode="numeric"
        maxLength={4}
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
        placeholder="Year"
        aria-label="Correct year"
        className="w-14 bg-[#242424] text-gray-300 text-xs text-center rounded-full py-1 placeholder:text-gray-500 focus:outline-hidden focus:ring-1 focus:ring-gray-500"
      />
      <button
        type="submit"
        className="text-gray-500 hover:text-gray-300 text-xs underline disabled:opacity-50 disabled:hover:text-gray-500"
        disabled={!valid}
        title="Shown year still wrong? Score the round with your own year"
      >
        ✎ Change year
      </button>
    </form>
  );
};

export default ChangeYear;
