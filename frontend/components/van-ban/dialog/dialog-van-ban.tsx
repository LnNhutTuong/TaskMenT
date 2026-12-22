"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QUYEN } from "@/constants/quyen";
import {
  taoVanBanDialogSchema,
  type VanBanDialogFormValues,
} from "@/features/van-ban/schema/van-ban.schema";
import {
  TrangThaiVanBan,
  type VanBanType,
} from "@/features/van-ban/type/van-ban.type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useDsLoaiVanBan } from "@/hooks/use-loai-van-ban";
import { usePermission } from "@/hooks/use-permission";
import { useTaiTepTin } from "@/hooks/use-tep-tin";
import { useSuaVanBan, useTaiVanBan } from "@/hooks/use-van-ban";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileText } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Controller, useForm } from "react-hook-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vanBan?: VanBanType | null;
};

type NoiDungProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vanBan?: VanBanType | null;
  taiTepTin: ReturnType<typeof useTaiTepTin>;
  taiVanBan: ReturnType<typeof useTaiVanBan>;
  suaVanBan: ReturnType<typeof useSuaVanBan>;
  dangGui: boolean;
};

function dinhDangDungLuong(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function NoiDungDialogVanBan({
  open,
  onOpenChange,
  vanBan,
  taiTepTin,
  taiVanBan,
  suaVanBan,
  dangGui,
}: NoiDungProps) {
  const isEdit = !!vanBan;
  const [tepTinId, setTepTinId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    data: dsLoaiVanBan,
    isLoading: dangTaiLoai,
    isError: loiTaiLoai,
    refetch: taiLaiLoai,
  } = useDsLoaiVanBan(false);
  const {
    data: cayBoPhan,
    isLoading: dangTaiBoPhan,
    isError: loiTaiBoPhan,
    refetch: taiLaiBoPhan,
  } = useCayBoPhan(false);
  const { coQuyenTaiBoPhan, isLoading: dangTaiQuyen } = usePermission();

  const schema = useMemo(() => taoVanBanDialogSchema(isEdit), [isEdit]);

  const form = useForm<VanBanDialogFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      loaiVanBanId: "",
      boPhanQuanLyId: "",
      soHieu: "",
      trichYeu: "",
      coQuanBanHanh: "",
      ngayBanHanh: "",
      trangThai: TrangThaiVanBan.CON_HIEU_LUC,
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!open) return;

    setTepTinId(null);
    reset(
      vanBan
        ? {
            file: undefined,
            loaiVanBanId: vanBan.loaiVanBan.id,
            boPhanQuanLyId: vanBan.boPhanQuanLy?.id ?? "",
            soHieu: vanBan.soHieu ?? "",
            trichYeu: vanBan.trichYeu,
            coQuanBanHanh: vanBan.coQuanBanHanh ?? "",
            ngayBanHanh: vanBan.ngayBanHanh
              ? vanBan.ngayBanHanh.slice(0, 10)
              : "",
            trangThai: vanBan.trangThai,
          }
        : {
            file: undefined,
            loaiVanBanId: "",
            boPhanQuanLyId: "",
            soHieu: "",
            trichYeu: "",
            coQuanBanHanh: "",
            ngayBanHanh: "",
            trangThai: TrangThaiVanBan.CON_HIEU_LUC,
          },
    );
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [open, vanBan, reset]);

  const dsBoPhanCoQuyen = useMemo(() => {
    if (!cayBoPhan) return [];
    const ds = lamPhang(cayBoPhan).filter(
      (bp) =>
        !bp.ngungHoatDong && coQuyenTaiBoPhan(QUYEN.VAN_BAN_TAI_LEN, bp.id),
    );
    if (
      vanBan?.boPhanQuanLy &&
      !ds.some((bp) => bp.id === vanBan.boPhanQuanLy?.id)
    ) {
      return [
        { id: vanBan.boPhanQuanLy.id, ten: vanBan.boPhanQuanLy.ten },
        ...ds,
      ];
    }
    return ds;
  }, [cayBoPhan, coQuyenTaiBoPhan, vanBan]);

  const dsLoaiVanBanChon = useMemo(() => {
    if (!dsLoaiVanBan) return [];
    if (
      vanBan?.loaiVanBan &&
      !dsLoaiVanBan.some((loai) => loai.id === vanBan.loaiVanBan.id)
    ) {
      return [
        { id: vanBan.loaiVanBan.id, ten: vanBan.loaiVanBan.ten, ma: "" },
        ...dsLoaiVanBan,
      ];
    }
    return dsLoaiVanBan;
  }, [dsLoaiVanBan, vanBan]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const tepDaChon = form.watch("file");

  if (dangTaiLoai || dangTaiBoPhan || dangTaiQuyen) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
        <div className="flex justify-end gap-2 pt-2">
          <Skeleton className="h-10 w-20" />
          <Skeleton className="h-10 w-28" />
        </div>
      </div>
    );
  }

  if (loiTaiLoai || loiTaiBoPhan) {
    return (
      <div className="space-y-3 py-4 text-center text-sm text-muted-foreground">
        <p>Không thể tải dữ liệu loại văn bản hoặc bộ phận.</p>
        <div className="flex justify-center gap-2">
          {loiTaiLoai && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => taiLaiLoai()}
            >
              Tải lại loại văn bản
            </Button>
          )}
          {loiTaiBoPhan && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => taiLaiBoPhan()}
            >
              Tải lại bộ phận
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!dsLoaiVanBan || !cayBoPhan) {
    return <></>;
  }

  const xuLyChonTep = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setTepTinId(null);

    if (file) {
      form.setValue("file", file, { shouldValidate: true });
      return;
    }

    form.resetField("file");
  };

  const onSubmit = async (giaTri: VanBanDialogFormValues) => {
    if (isEdit) {
      try {
        await suaVanBan.mutateAsync({
          loaiVanBanId: giaTri.loaiVanBanId,
          boPhanQuanLyId: giaTri.boPhanQuanLyId,
          soHieu: giaTri.soHieu.trim() || undefined,
          trichYeu: giaTri.trichYeu.trim(),
          coQuanBanHanh: giaTri.coQuanBanHanh.trim() || undefined,
          ngayBanHanh: giaTri.ngayBanHanh,
          trangThai: giaTri.trangThai,
        });
        reset();
        onOpenChange(false);
      } catch {
        // Lỗi đã được xử lý và hiển thị toast trong hook mutation
      }
      return;
    }

    if (!giaTri.file) return;
    const loaiVanBan = dsLoaiVanBan.find(
      (loai) => loai.id === giaTri.loaiVanBanId,
    );
    if (!loaiVanBan) return;

    try {
      let idTepTin = tepTinId;

      if (!idTepTin) {
        const tepTin = await taiTepTin.mutateAsync({
          file: giaTri.file,
          loaiVanBanMa: loaiVanBan.ma,
        });
        idTepTin = tepTin.id;
        setTepTinId(idTepTin);
      }

      await taiVanBan.mutateAsync({
        tepTinId: idTepTin,
        loaiVanBanId: giaTri.loaiVanBanId,
        boPhanQuanLyId: giaTri.boPhanQuanLyId,
        soHieu: giaTri.soHieu.trim() || undefined,
        trichYeu: giaTri.trichYeu.trim(),
        coQuanBanHanh: giaTri.coQuanBanHanh.trim() || undefined,
        ngayBanHanh: giaTri.ngayBanHanh,
      });

      setTepTinId(null);
      reset();
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      onOpenChange(false);
    } catch {
      // Lỗi đã được xử lý và hiển thị toast trong hook mutation
    }
  };

  const nhanNutGui = isEdit
    ? suaVanBan.isPending
      ? "Đang cập nhật..."
      : "Cập nhật"
    : taiTepTin.isPending
      ? "Đang tải tệp lên..."
      : taiVanBan.isPending
        ? "Đang lưu văn bản..."
        : "Lưu văn bản";

  const khongCoDuLieuChon =
    dsLoaiVanBanChon.length === 0 || dsBoPhanCoQuyen.length === 0;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <FieldGroup>
        {!isEdit && (
          <Field>
            <FieldLabel htmlFor="file">
              Tệp văn bản (PDF) <span className="text-destructive">*</span>
            </FieldLabel>
            <input
              ref={fileInputRef}
              id="file"
              type="file"
              accept="application/pdf"
              disabled={dangGui}
              onChange={xuLyChonTep}
              className="block w-full cursor-pointer rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-xs file:font-medium file:text-foreground hover:file:bg-muted/80 disabled:cursor-not-allowed disabled:opacity-50"
            />
            {tepDaChon instanceof File && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                <FileText className="h-4 w-4 shrink-0 text-foreground" />
                <span className="truncate font-medium text-foreground">
                  {tepDaChon.name}
                </span>
                <span className="shrink-0 tabular-nums">
                  ({dinhDangDungLuong(tepDaChon.size)})
                </span>
              </div>
            )}
            <FieldError errors={[form.formState.errors.file]} />
          </Field>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="loaiVanBanId">
              Loại văn bản <span className="text-destructive">*</span>
            </FieldLabel>
            <Controller control={form.control} name="loaiVanBanId" render={({ field }) => <Select
              id="loaiVanBanId"
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              disabled={dangGui || dsLoaiVanBanChon.length === 0}
              className="h-10 w-full border-input bg-background text-sm text-foreground"
            >
              <option value="">Chọn loại văn bản</option>
              {dsLoaiVanBanChon.map((loai) => (
                <option key={loai.id} value={loai.id}>
                  {loai.ten}
                </option>
              ))}
            </Select>} />
            {dsLoaiVanBanChon.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Chưa có loại văn bản nào đang sử dụng.
              </p>
            )}
            <FieldError errors={[form.formState.errors.loaiVanBanId]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="boPhanQuanLyId">
              Bộ phận quản lý <span className="text-destructive">*</span>
            </FieldLabel>
            <Controller control={form.control} name="boPhanQuanLyId" render={({ field }) => <Select
              id="boPhanQuanLyId"
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              disabled={dangGui || dsBoPhanCoQuyen.length === 0}
              className="h-10 w-full border-input bg-background text-sm text-foreground"
            >
              <option value="">Chọn bộ phận quản lý</option>
              {dsBoPhanCoQuyen.map((bp) => (
                <option key={bp.id} value={bp.id}>
                  {bp.ten}
                </option>
              ))}
            </Select>} />
            {dsBoPhanCoQuyen.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Bạn chưa có quyền tải văn bản lên ở bộ phận nào.
              </p>
            )}
            <FieldError errors={[form.formState.errors.boPhanQuanLyId]} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="soHieu">Số hiệu</FieldLabel>
            <Input
              id="soHieu"
              placeholder="Ví dụ: 123/QĐ-ĐHAG"
              disabled={dangGui}
              className="border-input bg-background text-foreground placeholder:text-muted-foreground"
              {...form.register("soHieu")}
            />
            <FieldError errors={[form.formState.errors.soHieu]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="ngayBanHanh">
              Ngày ban hành <span className="text-destructive">*</span>
            </FieldLabel>
            <Input
              id="ngayBanHanh"
              type="date"
              disabled={dangGui}
              className="border-input bg-background text-foreground"
              {...form.register("ngayBanHanh")}
            />
            <FieldError errors={[form.formState.errors.ngayBanHanh]} />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="coQuanBanHanh">Cơ quan ban hành</FieldLabel>
          <Input
            id="coQuanBanHanh"
            placeholder="Ví dụ: Trường Đại học An Giang"
            disabled={dangGui}
            className="border-input bg-background text-foreground placeholder:text-muted-foreground"
            {...form.register("coQuanBanHanh")}
          />
          <FieldError errors={[form.formState.errors.coQuanBanHanh]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="trichYeu">
            Trích yếu <span className="text-destructive">*</span>
          </FieldLabel>
          <textarea
            id="trichYeu"
            rows={3}
            placeholder="Nhập nội dung trích yếu văn bản..."
            disabled={dangGui}
            className="flex min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50"
            {...form.register("trichYeu")}
          />
          <FieldError errors={[form.formState.errors.trichYeu]} />
        </Field>

        {isEdit && (
          <Field>
            <FieldLabel htmlFor="trangThai">
              Trạng thái <span className="text-destructive">*</span>
            </FieldLabel>
            <Controller control={form.control} name="trangThai" render={({ field }) => <Select
              id="trangThai"
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              disabled={dangGui}
              className="h-10 w-full border-input bg-background text-sm text-foreground"
            >
              <option value={TrangThaiVanBan.CON_HIEU_LUC}>Còn hiệu lực</option>
              <option value={TrangThaiVanBan.HET_HIEU_LUC}>Hết hiệu lực</option>
              <option value={TrangThaiVanBan.DA_AN}>Đã ẩn</option>
            </Select>} />
            <FieldError errors={[form.formState.errors.trangThai]} />
          </Field>
        )}
      </FieldGroup>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={dangGui}
          onClick={() => onOpenChange(false)}
        >
          Hủy
        </Button>
        <Button type="submit" disabled={dangGui || khongCoDuLieuChon}>
          {nhanNutGui}
        </Button>
      </div>
    </form>
  );
}

export default function DialogVanBan({ open, onOpenChange, vanBan }: Props) {
  const isEdit = !!vanBan;
  const taiTepTin = useTaiTepTin();
  const taiVanBan = useTaiVanBan();
  const suaVanBan = useSuaVanBan(vanBan?.id ?? null);
  const dangGui = isEdit
    ? suaVanBan.isPending
    : taiTepTin.isPending || taiVanBan.isPending;

  const xuLyDongMo = (trangThaiMoi: boolean) => {
    if (dangGui) return;
    onOpenChange(trangThaiMoi);
  };

  return (
    <Dialog open={open} onOpenChange={xuLyDongMo}>
      <DialogContent
        className="max-h-[90vh] max-w-xl overflow-y-auto"
        onInteractOutside={(event) => {
          if (dangGui) event.preventDefault();
        }}
        onEscapeKeyDown={(event) => {
          if (dangGui) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Chỉnh sửa văn bản" : "Thêm văn bản"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Cập nhật thông tin văn bản."
              : "Tải lên tệp PDF và nhập thông tin văn bản mới."}
          </DialogDescription>
        </DialogHeader>

        <NoiDungDialogVanBan
          open={open}
          onOpenChange={xuLyDongMo}
          vanBan={vanBan}
          taiTepTin={taiTepTin}
          taiVanBan={taiVanBan}
          suaVanBan={suaVanBan}
          dangGui={dangGui}
        />
      </DialogContent>
    </Dialog>
  );
}
