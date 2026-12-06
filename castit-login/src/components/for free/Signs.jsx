import signs from "../../assets/yesno.png";

export default function Signs({ className = "" }) {
  return <img src={signs} alt="" className={`img-fluid ${className}`} />;
}
