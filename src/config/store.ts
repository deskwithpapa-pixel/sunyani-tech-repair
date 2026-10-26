export const STORE_CONFIG = {
  phone: {
    display: "+233 20 180 1637",
    raw: "+233201801637",
    local: "0201801637",
  },
  momo: {
    display: "0595061092",
    name: "Papa Kweku Andoh",
  },
  telecel: {
    display: "0201801637",
    name: "Papa Kweku Andoh",
  },
  payment: {
    methods: [
      {
        id: "mtn-momo",
        label: "MTN Mobile Money",
        number: "0595061092",
        display: "059 506 1092",
        accountName: "Papa Kweku Andoh",
      },
      {
        id: "telecel-cash",
        label: "Telecel Cash",
        number: "0201801637",
        display: "020 180 1637",
        accountName: "Papa Kweku Andoh",
      },
    ],
    instructions: [
      "Open your Mobile Money menu and choose Transfer Money.",
      "Send the exact total shown above to one of the recipient numbers.",
      "Use your order reference as the payment reference so we can match your transfer.",
    ],
    note: "Mobile Money payments are checked manually. Your order stays unpaid until iAURA Mobile verifies the transfer.",
  },
  email: "hello.iauramobile@gmail.com",
};
