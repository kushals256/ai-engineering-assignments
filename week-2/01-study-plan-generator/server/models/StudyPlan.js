import mongoose from "mongoose";
export const MAX_PLAN_CHARS = 50000;
const taskSchema = new mongoose.Schema({
  title:{type:String,required:true,trim:true,maxlength:500},
  completed:{type:Boolean,default:false}
});
const schema = new mongoose.Schema({
  goalId:{type:mongoose.Schema.Types.ObjectId,ref:"StudyGoal",required:true},
  title:{type:String,required:true,trim:true,maxlength:120},
  generatedPlan:{type:String,default:"",maxlength:MAX_PLAN_CHARS},
  source:{type:String,enum:["manual","ai"],default:"manual"},
  // Set only for AI plans saved through /api/plans/confirm. Unique + sparse so
  // the same preview cannot be saved twice, while manual plans (no previewId) are unaffected.
  previewId:{type:String,unique:true,sparse:true},
  tasks:[taskSchema]
},{timestamps:true});
export default mongoose.model("StudyPlan",schema);
