import express from 'express'
import Auth from '../middleware/Auth.js';
import { createAddress, DeleteAddress, Getaddress, updateAdddress, setDefaultAddress } from '../controller/addressController.js';

const AddressRouter = express.Router();

AddressRouter.post("/addtoaddress",Auth,createAddress);
AddressRouter.put("/updateaddress/:id",Auth,updateAdddress);
AddressRouter.put("/setdefault/:id",Auth,setDefaultAddress);
AddressRouter.delete("/deleteaddress/:id",Auth,DeleteAddress);
AddressRouter.get("/getaddress",Auth,Getaddress)


export default AddressRouter;