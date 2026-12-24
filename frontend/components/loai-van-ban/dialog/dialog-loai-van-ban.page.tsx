"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loaiVanBanSchema, type loaiVanBanForm } from "@/features/loai-van-ban/schema/loai-van-ban.schema";
import type { LoaiVanBanType, SuaLoaiVanBanBody, TaoLoaiVanBanBody } from "@/features/loai-van-ban/type/loai-van-ban.type";
import { useSuaLoaiVb, useTaoLoaiVb } from "@/hooks/use-loai-van-ban";
import { boDau } from "@/utils/xu-ly-chuoi";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useRef, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    loaiVanBan: LoaiVanBanType | null;
    cacMaDaCo: string[];
};

const goiYMaLoaiVanBan = (ten: string, cacMaDaCo: Set<string>) => {
    const cacTu = boDau(ten).split(/[^a-z0-9]+/).filter(Boolean);
    if (!cacTu.length) return "";

    const maGoc = cacTu.join("_").toUpperCase();
    let ma = maGoc;
    let thuTu = 2;
    while (cacMaDaCo.has(ma)) {
        ma = `${maGoc}_${thuTu++}`;
    }

    return ma;
};

export default function DialogLoaiVanBan({ open, onOpenChange, loaiVanBan, cacMaDaCo }: Props) {
    const isEdit = !!loaiVanBan;
    const daSuaMaTay = useRef(false);
    const cacMaDaCoChuanHoa = useMemo(
        () => new Set(cacMaDaCo.map((ma) => ma.toUpperCase())),
        [cacMaDaCo],
    );
    const form = useForm<loaiVanBanForm>({
        resolver: zodResolver(loaiVanBanSchema),
        defaultValues: {
            ma: "",
            ten: "",
            moTa: "",
            thuTu: 0,
        },
    });
    const maField = form.register("ma");
    const tenField = form.register("ten");
    const { getValues, reset, setValue } = form;
    const tao = useTaoLoaiVb();
    const sua = useSuaLoaiVb(loaiVanBan?.id ?? null);
    const dangGui = isEdit ? sua.isPending : tao.isPending;
    const capNhatMaGoiY = (ten: string) => {
        if (isEdit || daSuaMaTay.current) return;

        setValue("ma", goiYMaLoaiVanBan(ten, cacMaDaCoChuanHoa), { shouldDirty: true, shouldValidate: true });
    };
    const vietHoaChuCaiDau = (event: ChangeEvent<HTMLInputElement>) => {
        const { value } = event.target;
        if (!value || (event.nativeEvent instanceof InputEvent && event.nativeEvent.isComposing)) return;

        const viTriChuCaiDau = value.search(/\p{L}/u);
        if (viTriChuCaiDau < 0) return;

        const chuCaiDau = value[viTriChuCaiDau];
        const chuCaiDaVietHoa = chuCaiDau.toLocaleUpperCase("vi-VN");
        if (chuCaiDau === chuCaiDaVietHoa) return;

        const tenMoi = `${value.slice(0, viTriChuCaiDau)}${chuCaiDaVietHoa}${value.slice(viTriChuCaiDau + 1)}`;
        form.setValue("ten", tenMoi, { shouldDirty: true, shouldValidate: true });
    };

    useEffect(() => {
        if (!open) return;

        daSuaMaTay.current = false;
        reset(loaiVanBan ? {
            ma: loaiVanBan.ma,
            ten: loaiVanBan.ten,
            moTa: loaiVanBan.moTa ?? "",
            thuTu: loaiVanBan.thuTu,
        } : {
            ma: "",
            ten: "",
            moTa: "",
            thuTu: 0,
        });
    }, [open, loaiVanBan, reset]);

    useEffect(() => {
        if (!open || isEdit || daSuaMaTay.current) return;

        setValue("ma", goiYMaLoaiVanBan(getValues("ten"), cacMaDaCoChuanHoa), { shouldValidate: true });
    }, [cacMaDaCoChuanHoa, getValues, isEdit, open, setValue]);

    const onSubmit = (giaTri: loaiVanBanForm) => {
        if (!loaiVanBan) {
            const body: TaoLoaiVanBanBody = {
                ma: giaTri.ma,
                ten: giaTri.ten,
                moTa: giaTri.moTa || undefined,
                thuTu: giaTri.thuTu ?? 0,
            };

            tao.mutate(body, { onSuccess: () => onOpenChange(false) });
            return;
        }

        const body: SuaLoaiVanBanBody = {};
        if (giaTri.ten !== loaiVanBan.ten) body.ten = giaTri.ten;
        if (giaTri.moTa !== (loaiVanBan.moTa ?? "")) body.moTa = giaTri.moTa;
        if (giaTri.thuTu !== loaiVanBan.thuTu && giaTri.thuTu !== undefined) body.thuTu = giaTri.thuTu;

        if (Object.keys(body).length === 0) {
            onOpenChange(false);
            toast.message("Không có gì thay đổi");
            return;
        }

        sua.mutate(body, { onSuccess: () => onOpenChange(false) });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{isEdit ? "Sửa loại văn bản" : "Thêm loại văn bản"}</DialogTitle>
                    <DialogDescription>Nhập thông tin để {isEdit ? "cập nhật" : "tạo"} loại văn bản.</DialogDescription>
                </DialogHeader>

                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FieldGroup>
                        <Field>
                            <FieldLabel htmlFor="ma">
                                Mã <span className="text-xs text-muted-foreground">Được gợi ý từ tên, bạn có thể chỉnh sửa.</span>
                            </FieldLabel>
                            <Input
                                id="ma"
                                className="border-input bg-background text-foreground"
                                {...maField}
                                onChange={(event) => {
                                    maField.onChange(event);
                                    daSuaMaTay.current = event.target.value !== "";
                                }}
                                readOnly={isEdit}
                            />
                            <FieldError errors={[form.formState.errors.ma]} />
                        </Field>

                        <Field>
                            <FieldLabel htmlFor="ten">Tên</FieldLabel>
                            <Input
                                id="ten"
                                className="border-input bg-background text-foreground"
                                {...tenField}
                                onChange={(event) => {
                                    tenField.onChange(event);
                                    capNhatMaGoiY(event.target.value);
                                    vietHoaChuCaiDau(event);
                                }}
                            />
                            <FieldError errors={[form.formState.errors.ten]} />
                        </Field>

                        <Field>
                            <FieldLabel htmlFor="moTa">Mô tả</FieldLabel>
                            <textarea
                                id="moTa"
                                className="flex min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                {...form.register("moTa")}
                            />
                            <FieldError errors={[form.formState.errors.moTa]} />
                        </Field>

                        <Field>
                            <FieldLabel htmlFor="thuTu">Thứ tự</FieldLabel>
                            <Input
                                id="thuTu"
                                type="number"
                                className="border-input bg-background text-foreground"
                                {...form.register("thuTu", { setValueAs: (value: string) => value === "" ? undefined : Number(value) })}
                            />
                            <FieldError errors={[form.formState.errors.thuTu]} />
                        </Field>
                    </FieldGroup>

                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
                        <Button type="submit" disabled={dangGui}>{dangGui ? "Đang lưu..." : "Lưu"}</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
