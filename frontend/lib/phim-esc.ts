// Dialog (Radix) và Sheet (Base UI) là hai lớp độc lập: không chặn thì một lần Esc đóng cả hai.

// Dùng trong DialogContent: Esc chỉ tác động lên dialog.
export function giuSheetKhiNhanEsc(event: KeyboardEvent) {
  // Dropdown trong dialog đang mở thì Esc chỉ đóng dropdown, giữ nguyên dialog.
  if (document.querySelector('[role="dialog"][data-state="open"] [data-popup-open]')) event.preventDefault();
  else event.stopPropagation();
}

// Dùng trong Sheet: còn dialog đang mở thì Esc đó là của dialog/dropdown.
export function coDialogDangMo() {
  return !!document.querySelector('[role="dialog"][data-state="open"]');
}
