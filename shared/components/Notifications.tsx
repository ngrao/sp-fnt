import React from "react";

export default function Notifications() {
  return (
    <div className="bg-white rounded-xl shadow p-4 flex flex-col min-w-[260px]">
      <h3 className="font-semibold mb-2">Notifications</h3>
      <ul className="text-xs text-gray-600 space-y-2">
        <li>Suspended contractor reactivated</li>
        <li>Invoice payment received</li>
        <li>Quote approved</li>
        <li>Contractor suspended</li>
      </ul>
    </div>
  );
}
