"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  buocQuyTrinhSchema,
  type BuocQuyTrinhFormValues,
} from "@/features/quy-trinh/schema/quy-trinh.schema";
import type { BuocQuyTrinhType } from "@/features/quy-trinh/type/quy-trinh.types";
import { goiYMaBuoc } from "@/utils/quy-trinh/goi-y-ma-buoc";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";

type DialogBuocQuyTrinhProps = {
  open: boolean;
  cheDo: "tao" | "sua";
  buoc?: BuocQuyTrinhType | null;
  thuTuMacDinh: number;
  dangLuu: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: BuocQuyTrinhFormValues) => void;
};

export function DialogBuocQuyTrinh({
  open,
  cheDo,
  buoc,
  thuTuMacDinh,
  dangLuu,
  onOpenChange,
  onSubmit,
}: DialogBuocQuyTrinhProps) {
  const [daSuaMaTay, setDaSuaMaTay] = useState(false);
  const xuLyDoiOpen = (nextOpen: boolean) => {
    if (!nextOpen) setDaSuaMaTay(false);
    onOpenChange(nextOpen);
  };
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<BuocQuyTrinhFormValues>({
    resolver: zodResolver(buocQuyTrinhSchema),
    defaultValues: {
      ten: "",
      nhan: "",
      mau: "#64748b",
      laBuocDau: false,
      laBuocCuoi: false,
      thuTu: thuTuMacDinh,
    },
  });

  useEffect(() => {
    if (!open) return;

    if (cheDo === "sua" && buoc) {
      reset({
        ten: buoc.ten,
        nhan: buoc.nhan,
        mau: buoc.mau ?? "#64748b",
        laBuocDau: buoc.laBuocDau,
        laBuocCuoi: buoc.laBuocCuoi,
        thuTu: buoc.thuTu,
      });
      return;
    }

    reset({
      ten: "",
      nhan: "",
      mau: "#64748b",
      laBuocDau: false,
      laBuocCuoi: false,
      thuTu: thuTuMacDinh,
    });
  }, [open, cheDo, buoc, thuTuMacDinh, reset]);

  return (
    <Dialog open={open} onOpenChange={xuLyDoiOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {cheDo === "sua" ? "Sửa bước" : "Thêm bước"}
          </DialogTitle>
          <DialogDescription>
            {cheDo === "sua"
              ? "Cập nhật thông tin bước quy trình."
              : "Thêm bước mới vào quy trình."}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="buoc-nhan">Nhãn</FieldLabel>
              <Input
                id="buoc-nhan"
                {...register("nhan", {
                  onChange: (event) => {
                    if (cheDo === "tao" && !daSuaMaTay) {
                      setValue("ten", goiYMaBuoc(event.target.value), {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    }
                  },
                })}
              />
              <FieldError errors={[errors.nhan]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="buoc-ten">Mã bước</FieldLabel>
              <Input
                id="buoc-ten"
                className="font-mono"
                {...register("ten", {
                  onChange: (event) => {
                    setDaSuaMaTay(event.target.value !== "");
                  },
                })}
              />
              <FieldError errors={[errors.ten]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="buoc-mau">Màu</FieldLabel>
              <Controller
                control={control}
                name="mau"
                render={({ field }) => (
                  <Input
                    id="buoc-mau"
                    type="color"
                    className="h-10 w-16 p-1"
                    value={field.value || "#64748b"}
                    onChange={field.onChange}
                  />
                )}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="buoc-thu-tu">Thứ tự</FieldLabel>
                <Input
                  id="buoc-thu-tu"
                  type="number"
                  min={0}
                  {...register("thuTu", { valueAsNumber: true })}
                />
                <FieldError errors={[errors.thuTu]} />
              </Field>

              <div className="flex flex-col gap-2 pt-6 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" {...register("laBuocDau")} />
                  Bước đầu
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" {...register("laBuocCuoi")} />
                  Bước cuối
                </label>
              </div>
            </div>
          </FieldGroup>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => xuLyDoiOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={dangLuu}>
              Lưu bước
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
