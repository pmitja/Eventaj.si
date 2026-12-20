import { InquiryReceipt, type ReceiptProps } from "./confirmation";
export const NotificationEmail = ({ totalPrice, ...props }: ReceiptProps & { totalPrice: number }) => (
  <InquiryReceipt {...props} internalTotal={totalPrice} />
);
export default NotificationEmail;
