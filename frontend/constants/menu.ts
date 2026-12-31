import { BookOpen, Building2, Gauge, LayoutDashboard, ShieldCheck, Users, BookMarked, Target, Calculator, GitBranch, ListTodo, Layers3 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { QUYEN } from "@/constants/quyen";
import type { MaQuyen } from "@/constants/quyen";

// ==============================================================================
// DANH SÁCH MỤC MENU THANH BÊN
// - quyen:    chỉ hiện mục khi người dùng có quyền này ở bất kỳ bộ phận nào (FE-5 mới dùng).
// - chiAdmin: chỉ hiện cho ADMIN (dùng cho trang mà backend khóa bằng AdminGuard).
// - Không có cả hai: ai đăng nhập cũng thấy.
// - theoBoPhan: trang lọc theo bộ phận đang chọn trên thanh đầu trang, quyền xét tại bộ phận đó.
// Chỉ thêm mục khi trang tương ứng đã có, để bấm vào không bị 404.
// ==============================================================================

export type MucMenuCon = {
  ten: string;
  duongDan: string;
  icon: LucideIcon;
  quyen?: MaQuyen;
  chiAdmin?: boolean;
  theoBoPhan?: boolean;
};

export type MucMenu = {
  ten: string;
  duongDan: string;
  icon: LucideIcon;
  quyen?: MaQuyen;
  chiAdmin?: boolean;
  theoBoPhan?: boolean;
  con?: MucMenuCon[];
};

export const DANH_SACH_MENU: MucMenu[] = [
  {
    ten: "Trang chính",
    duongDan: "/trang-chu",
    icon: LayoutDashboard,
  },
   {
    ten: "Người dùng",
    duongDan: "/nguoi-dung",
    icon: Users,
    quyen: QUYEN.NGUOI_DUNG_XEM,
  },
  {
    ten: "Bộ phận",
    duongDan: "/bo-phan",
    icon: Building2,
    quyen: QUYEN.BO_PHAN_XEM,
  },
  {
    ten: "OKR | Mục tiêu",
    duongDan: "/muc-tieu",
    icon: Target,
    quyen: QUYEN.MUC_TIEU_XEM,
    theoBoPhan: true,
  },
  {
    ten: "KPI & Nhiệm vụ",
    duongDan: "/nhiem-vu",
    icon: Layers3,
    con: [
      {
        ten: "Nhiệm vụ",
        duongDan: "/nhiem-vu",
        icon: ListTodo,
        quyen: QUYEN.NHIEM_VU_XEM,
        theoBoPhan: true,
      },
      {
        ten: "Chỉ số KPI",
        duongDan: "/chi-so",
        icon: Gauge,
        quyen: QUYEN.CHI_SO_XEM,
        theoBoPhan: true,
      },
      {
        ten: "Công thức KPI",
        duongDan: "/cong-thuc",
        icon: Calculator,
        quyen: QUYEN.CONG_THUC_XEM,
        theoBoPhan: true,
      },
    ],
  },
  {
    ten: "Quy trình",
    duongDan: "/quy-trinh",
    icon: GitBranch,
    quyen: QUYEN.QUY_TRINH_XEM,
    theoBoPhan: true,
  },
  {
    ten: "Văn bản",
    duongDan: "/van-ban",
    icon: BookOpen,
    // quyen: QUYEN.VAN_BAN_XEM,
    con: [
      {
        ten: "Loại văn bản",
        duongDan: "/van-ban/loai-van-ban",
        icon: BookMarked,
        quyen: QUYEN.LOAI_VAN_BAN_QUAN_LY,
      },
    ],
  },
  {
    ten: "Vai trò và quyền",
    duongDan: "/vai-tro",
    icon: ShieldCheck,
    chiAdmin: true,
  },
];
