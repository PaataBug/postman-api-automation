// Adapt the legacy names actually referenced by postman-collection 4.4.
const { faker: f } = require("@faker-js/faker/locale/en");
const image = { ...f.image, imageUrl: f.image.url };
for (const category of "abstract animals business cats city food nightlife fashion people nature sports transport".split(
  " ",
)) {
  image[category] = () => f.image.url();
}
module.exports = {
  ...f,
  image,
  address: { ...f.location, streetName: f.location.street },
  name: { ...f.person, findName: f.person.fullName },
  phone: {
    ...f.phone,
    phoneNumberFormat: () => f.helpers.replaceSymbols("###-###-####"),
  },
  datatype: { ...f.datatype, number: f.number.int, uuid: f.string.uuid },
  random: {
    word: f.word.sample,
    alphaNumeric: f.string.alphanumeric,
    arrayElement: f.helpers.arrayElement,
  },
  commerce: { ...f.commerce, color: f.color.human },
  company: {
    ...f.company,
    companyName: f.company.name,
    companySuffix: () => f.helpers.arrayElement(["Inc", "LLC", "Ltd"]),
    bs: f.company.buzzPhrase,
    bsAdjective: f.company.buzzAdjective,
    bsBuzz: f.company.buzzVerb,
    bsNoun: f.company.buzzNoun,
  },
  finance: {
    ...f.finance,
    account: f.finance.accountNumber,
    mask: () => "***" + f.string.numeric(4),
  },
  internet: {
    ...f.internet,
    userName: f.internet.username,
    color: f.color.rgb,
  },
};
