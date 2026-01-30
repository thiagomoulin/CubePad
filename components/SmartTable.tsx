import React from 'react';
import { GroupData } from '../types';

interface SmartTableProps {
  data: GroupData[];
  onChange: (newData: GroupData[]) => void;
}

const SmartTable: React.FC<SmartTableProps> = ({ data, onChange }) => {
  // Determine max rows for rendering grid (increased base to 50)
  const maxRows = Math.max(50, ...data.map(g => g.values.length + 5));
  
  const handleHeaderChange = (index: number, newName: string) => {
    const newData = [...data];
    newData[index].name = newName;
    onChange(newData);
  };

  const handleValueChange = (groupIndex: number, valueIndex: number, newValue: string) => {
    const newData = [...data];
    // Allow empty string to delete
    if (newValue.trim() === '') {
      newData[groupIndex].values.splice(valueIndex, 1);
    } else {
      const parsed = parseFloat(newValue);
      if (!isNaN(parsed)) {
        newData[groupIndex].values[valueIndex] = parsed;
      } else {
         // If partial edit, we might store as temp, but for strictness we ignore invalid unless it's just being typed
      }
    }
    onChange(newData);
  };

  const addGroup = () => {
    onChange([
      ...data,
      { id: `group-${Date.now()}`, name: `Group ${String.fromCharCode(65 + data.length)}`, values: [] }
    ]);
  };

  const removeGroup = (index: number) => {
    const newData = [...data];
    newData.splice(index, 1);
    onChange(newData);
  };

  // Paste Handler
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const clipboardData = e.clipboardData.getData('text/plain');
    const rows = clipboardData.split(/\r\n|\n|\r/).filter(row => row.trim() !== '');
    
    if (rows.length === 0) return;

    // Detect structure
    // We assume tab-separated
    const matrix = rows.map(row => row.split('\t'));
    
    // Transpose logic: user pastes columns as they appear in Excel
    // First row is headers
    const headers = matrix[0];
    const valuesMatrix = matrix.slice(1);

    const newGroups: GroupData[] = headers.map((header, colIndex) => {
      const values: number[] = [];
      for (let r = 0; r < valuesMatrix.length; r++) {
        const cell = valuesMatrix[r][colIndex];
        if (cell && cell.trim() !== '') {
            const parsed = parseFloat(cell.trim());
            if (!isNaN(parsed)) values.push(parsed);
        }
      }
      return {
        id: `group-${Date.now()}-${colIndex}`,
        name: header.trim() || `Group ${colIndex + 1}`,
        values
      };
    });

    onChange(newGroups);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
      <div className="bg-gray-50 p-2 border-b border-gray-200 flex justify-between items-center">
        <h3 className="text-sm font-semibold text-gray-700">Data Table</h3>
      </div>
      
      <div className="overflow-auto flex-1 p-0 relative bg-white" onPaste={handlePaste}>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              {data.map((group, i) => (
                <th key={group.id} className="border bg-gray-100 min-w-[100px] p-0 relative group">
                  <div className="flex items-center">
                    <input
                      type="text"
                      className="w-full bg-gray-100 text-black p-2 font-bold text-center focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={group.name}
                      onChange={(e) => handleHeaderChange(i, e.target.value)}
                    />
                    <button 
                        onClick={() => removeGroup(i)}
                        className="absolute right-1 top-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 px-1"
                        title="Remove Column"
                    >
                        &times;
                    </button>
                  </div>
                </th>
              ))}
              <th className="border bg-gray-50 p-2 min-w-[40px] text-center">
                <button 
                  onClick={addGroup}
                  className="text-blue-600 hover:text-blue-800 font-bold text-lg"
                  title="Add Group"
                >
                  +
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: maxRows }).map((_, rowIndex) => (
              <tr key={rowIndex}>
                {data.map((group, groupIndex) => (
                  <td key={`${group.id}-row-${rowIndex}`} className="border p-0 bg-white">
                    <input
                      type="number"
                      step="any"
                      className="w-full p-2 text-right text-black bg-white focus:bg-blue-50 focus:outline-none"
                      value={group.values[rowIndex] !== undefined ? group.values[rowIndex] : ''}
                      onChange={(e) => handleValueChange(groupIndex, rowIndex, e.target.value)}
                    />
                  </td>
                ))}
                <td className="border bg-gray-50"></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bg-yellow-50 p-2 text-xs text-yellow-800 border-t border-yellow-200">
        Click table & paste (Ctrl+V) data formatted as Columns.
      </div>
    </div>
  );
};

export default SmartTable;