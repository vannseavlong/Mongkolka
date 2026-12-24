"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@mongkolka/ui/alert-dialog";
import { formatUsd } from "../lib/request-view";

interface AcceptDialogProps {
  open: boolean;
  price: string;
  yearly: number | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function AcceptDialog({ open, price, yearly, onOpenChange, onConfirm }: AcceptDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Accept this quote?</AlertDialogTitle>
          <AlertDialogDescription>
            You agree to the work described in the quote for {price}
            {yearly ? `, and ${formatUsd(yearly)} each year` : ""}. Nothing is paid here in the app. After you accept, we contact you and agree on payment
            with you directly.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Not yet</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Yes, accept</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
